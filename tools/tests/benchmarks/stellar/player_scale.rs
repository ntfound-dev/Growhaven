//! Scale benchmark with actual optimized WASM and transaction-scoped hosts.
//! Mocked authorization, persistent ledger state, network-verified compute limits and remaining default resource checks.
extern crate std;
use crate::*;
use soroban_sdk::testutils::cost_estimate::NetworkInvocationResourceLimits;
use crate::test::{command_done,run_command};
use soroban_sdk::{TryFromVal,testutils::{Address as _,EnvTestConfig,Ledger,LedgerInfo,SnapshotSource,SnapshotSourceInput,HostError},xdr::{ToXdr,LedgerKey,LedgerEntry,ScAddress,AccountId,PublicKey,Uint256}};
use std::{io::Write,time::Instant,rc::Rc,cell::RefCell,collections::BTreeMap,path::Path};

const CHECKPOINTS:[u32;5]=[1_000,10_000,100_000,500_000,1_000_000];

#[derive(Default)]
struct Totals{
    calls:u64,cpu:u128,writes:u128,fee:i128,
    peak_cpu:u64,peak_mem:u64,peak_write_bytes:u32,peak_write_entries:u32,
}
impl Totals{
    fn observe(&mut self,e:&Env){
        let cost=e.cost_estimate();
        let r=cost.resources();
        self.calls+=1;
        // SDK 26 exposes CPU and memory counters as signed i64; reject invalid negative values.
        let cpu=u64::try_from(r.instructions).expect("nonnegative instruction count");
        let mem=u64::try_from(r.mem_bytes).expect("nonnegative memory count");
        self.cpu+=u128::from(cpu);
        self.writes+=u128::from(r.write_bytes);
        self.fee+=i128::from(cost.fee().total);
        self.peak_cpu=self.peak_cpu.max(cpu);
        self.peak_mem=self.peak_mem.max(mem);
        self.peak_write_bytes=self.peak_write_bytes.max(r.write_bytes);
        self.peak_write_entries=self.peak_write_entries.max(r.write_entries);
    }
    fn report(&self,n:u32,operation:&str){
        std::println!("SCALE_TOTAL players={} op={} calls={} cpu_total={} cpu_mean={} cpu_peak={} mem_peak_bytes={} write_total_bytes={} write_peak_bytes={} write_entries_peak={} fee_sdk_stroops_total={} fee_sdk_stroops_mean={}",
            n,operation,self.calls,self.cpu,self.cpu/u128::from(self.calls),self.peak_cpu,self.peak_mem,self.writes,self.peak_write_bytes,self.peak_write_entries,self.fee,self.fee/i128::from(self.calls));
    }
}
fn sample(e:&Env,n:u32,operation:&str){
    std::println!("SCALE_SAMPLE players={} op={} resources={:?} fee_sdk_stroops={:?}",
        n,operation,e.cost_estimate().resources(),e.cost_estimate().fee());
}

// Only the accessed entries are loaded into each transaction host. Keeping
// the full ledger in one Host turns metered map copies into population-sized
// work, unlike a fresh network transaction. The backing store preserves all
// entries and TTLs; no per-shard resets, synthetic rank nodes or fake balances.
type Entry=(Rc<LedgerEntry>,Option<u32>);
#[derive(Default)]
struct LedgerStore(RefCell<BTreeMap<Rc<LedgerKey>,Entry>>);
impl SnapshotSource for LedgerStore{
    fn get(&self,key:&Rc<LedgerKey>)->Result<Option<Entry>,HostError>{
        Ok(self.0.borrow().get(key).cloned())
    }
}
impl LedgerStore{
    fn commit(&self,e:&Env){
        let changed=e.host().get_stored_entries().expect("read transaction ledger entries");
        let mut ledger=self.0.borrow_mut();
        for (key,value) in changed{
            if let Some(value)=value{ledger.insert(key,value);}else{ledger.remove(&key);}
        }
    }
}
struct Chain{
    store:Rc<LedgerStore>,info:LedgerInfo,world:ScAddress,rank:ScAddress,tx:u64,cpu:u64,mem:u64,
}
fn config()->EnvTestConfig{
    let mut c=EnvTestConfig::default();c.capture_snapshot_at_drop=false;c
}
fn address(e:&Env,a:&ScAddress)->Address{Address::try_from_val(e,a).expect("valid ledger address")}
fn wallet(i:u32)->ScAddress{
    let mut pk=[0u8;32];pk[..8].copy_from_slice(b"GH_SCALE");pk[28..].copy_from_slice(&i.to_be_bytes());
    ScAddress::Account(AccountId(PublicKey::PublicKeyTypeEd25519(Uint256(pk))))
}
impl Chain{
    fn new()->Self{
        let e=Env::new_with_config(config());e.mock_all_auths();e.ledger().set_timestamp(1000);
        let predicted=|id:u8|->ScAddress{
            e.deployer().with_address(address(&e,&wallet(0)),soroban_sdk::BytesN::from_array(&e,&[id;32])).deployed_address().into()
        };
        let world=predicted(1);let rank=predicted(2);let rules=predicted(3);let settlement=predicted(4);let commerce=predicted(5);
        // Limits must be supplied by the read-only RPC probe; never substitute an
        // arbitrary higher ceiling to make an upload pass.
        let cpu=std::env::var("STELLAR_TX_CPU").expect("verified RPC CPU limit").parse::<u64>().expect("CPU limit");
        let mem=std::env::var("STELLAR_TX_MEMORY").expect("verified RPC memory limit").parse::<u64>().expect("memory limit");
        assert!(cpu>0&&mem>0&&cpu<=i64::MAX as u64&&mem<=i64::MAX as u64);
        std::println!("SCALE_SETUP phase=limits cpu={} memory={}",cpu,mem);
        let mut chain=Self{store:Rc::new(LedgerStore::default()),info:e.ledger().get(),world:world.clone(),rank:rank.clone(),tx:0,cpu,mem};
        let dir=std::env::var("STELLAR_WASM_DIR").expect("set STELLAR_WASM_DIR to optimized artifacts");
        let mut upload=|name:&str|{
            let bytes=std::fs::read(Path::new(&dir).join(name)).expect("read optimized WASM");
            std::println!("SCALE_SETUP phase=upload artifact={} bytes={}",name,bytes.len());
            std::io::stdout().flush().unwrap();
            chain.invoke(|e,_,_|{
                let hash=e.deployer().upload_contract_wasm(bytes.as_slice());
                std::println!("SCALE_SETUP_RESULT phase=upload artifact={} resources={:?}",name,e.cost_estimate().resources());
                hash.to_array()
            })
        };
        // Upload each executable in its own transaction, as on the network.
        let rank_hash=upload("growhaven_ranking.wasm");
        let rules_hash=upload("growhaven_rules.wasm");
        let settlement_hash=upload("growhaven_settlement.wasm");
        let commerce_hash=upload("growhaven_commerce.wasm");
        let world_hash=upload("growhaven_stellar.wasm");
        // Constructor transactions are separate from uploads, with predicted
        // IDs resolving the immutable reciprocal World/module bindings.
        std::println!("SCALE_SETUP phase=deploy contract=Ranking");
        chain.invoke(|e,_,_|{
            let actual=e.deployer().with_address(address(e,&wallet(0)),soroban_sdk::BytesN::from_array(e,&[2;32])).deploy_v2(soroban_sdk::BytesN::from_array(e,&rank_hash),(address(e,&world),));
            assert_eq!(ScAddress::from(actual),rank);
            std::println!("SCALE_SETUP_RESULT phase=deploy contract=Ranking resources={:?}",e.cost_estimate().resources());
        });
        std::println!("SCALE_SETUP phase=deploy contract=Rules");
        chain.invoke(|e,_,_|{
            let actual=e.deployer().with_address(address(e,&wallet(0)),soroban_sdk::BytesN::from_array(e,&[3;32])).deploy_v2(soroban_sdk::BytesN::from_array(e,&rules_hash),());
            assert_eq!(ScAddress::from(actual),rules);
            std::println!("SCALE_SETUP_RESULT phase=deploy contract=Rules resources={:?}",e.cost_estimate().resources());
        });
        std::println!("SCALE_SETUP phase=deploy contract=Settlement");
        chain.invoke(|e,_,_|{
            let actual=e.deployer().with_address(address(e,&wallet(0)),soroban_sdk::BytesN::from_array(e,&[4;32])).deploy_v2(soroban_sdk::BytesN::from_array(e,&settlement_hash),(address(e,&world),growhaven_settlement::StakeConfig::Disabled));
            assert_eq!(ScAddress::from(actual),settlement);
            std::println!("SCALE_SETUP_RESULT phase=deploy contract=Settlement resources={:?}",e.cost_estimate().resources());
        });
        std::println!("SCALE_SETUP phase=deploy contract=Commerce");
        chain.invoke(|e,_,_|{
            let actual=e.deployer().with_address(address(e,&wallet(0)),soroban_sdk::BytesN::from_array(e,&[5;32])).deploy_v2(soroban_sdk::BytesN::from_array(e,&commerce_hash),(address(e,&world),address(e,&settlement)));
            assert_eq!(ScAddress::from(actual),commerce);
            std::println!("SCALE_SETUP_RESULT phase=deploy contract=Commerce resources={:?}",e.cost_estimate().resources());
        });
        std::println!("SCALE_SETUP phase=deploy contract=World");
        chain.invoke(|e,_,_|{
            let actual=e.deployer().with_address(address(e,&wallet(0)),soroban_sdk::BytesN::from_array(e,&[1;32])).deploy_v2(soroban_sdk::BytesN::from_array(e,&world_hash),(address(e,&settlement),ReviewConfig::Disabled,address(e,&rank),address(e,&rules),address(e,&commerce)));
            assert_eq!(ScAddress::from(actual),world);
            std::println!("SCALE_SETUP_RESULT phase=deploy contract=World resources={:?}",e.cost_estimate().resources());
        });
        chain.invoke(|e,c,_|{
            for (kind,expected) in [(1,&commerce),(2,&rules),(3,&rank),(4,&settlement)]{
                assert_eq!(&ScAddress::from(c.contract_addr(&kind)),expected);
            }
            assert_eq!(c.stat(&1),0);
            std::println!("SCALE_SETUP_RESULT phase=bindings verified=true");
            let _=e;
        });
        chain
    }
    fn invoke<T>(&mut self,op:impl FnOnce(&Env,&WorldClient<'_>,&Address)->T)->T{
        self.tx+=1;
        let mut e=Env::from_ledger_snapshot(SnapshotSourceInput{source:self.store.clone(),ledger_info:Some(self.info.clone()),snapshot:None});
        e.set_config(config());
        // Match the independently retrieved network compute limits. All other
        // SDK default resource checks remain active, including storage limits.
        e.cost_estimate().budget().reset_limits(self.cpu,self.mem);
        let mut limits=soroban_env_host::InvocationResourceLimits::mainnet();
        limits.instructions=self.cpu as i64;limits.mem_bytes=self.mem as i64;
        e.cost_estimate().enforce_resource_limits(limits);
        // Preserve default diagnostics and invocation limits: they are required
        // by SDK 26 to account for storage, events, rent and resource limits.
        e.mock_all_auths();
        let mut seed=[0u8;32];seed[24..].copy_from_slice(&self.tx.to_be_bytes());
        e.host().set_base_prng_seed(seed).expect("unique transaction PRNG");
        let world=address(&e,&self.world);let rank=address(&e,&self.rank);
        let c=WorldClient::new(&e,&world);
        let result=match std::panic::catch_unwind(std::panic::AssertUnwindSafe(||op(&e,&c,&rank))){
            Ok(value)=>value,
            Err(err)=>{
                let budget=e.host().budget_cloned();
                std::eprintln!("SCALE_FAILURE tx={} cpu={:?} memory={:?} last_resources={:?}",self.tx,budget.get_cpu_insns_consumed(),budget.get_mem_bytes_consumed(),e.host().get_last_invocation_resources());
                std::panic::resume_unwind(err);
            }
        };
        // Commit only a completed invocation, preserving actual ledger entries.
        self.store.commit(&e);
        result
    }
    fn command(&mut self,n:u32,i:u32,op:&str,make:impl FnOnce(&Env)->WorldCmd){
        self.invoke(|e,c,_|{
            let owner=address(e,&wallet(i));
            command_done(run_command(c,&owner,&make(e)));
            sample(e,n,op);
        })
    }
}
#[test]
#[ignore = "long-running WASM scale benchmark; run explicitly"]
fn stellar_player_scale(){
    let max=std::env::var("BENCHMARK_PLAYERS").ok().map(|x|x.parse::<u32>().expect("invalid population")).unwrap_or(1_000);
    assert!(CHECKPOINTS.contains(&max),"unsupported benchmark population");
    let mut chain=Chain::new();let started=Instant::now();
    let mut create=Totals::default();let mut starter=Totals::default();let mut xdr_sum=0u128;
    for i in 1..=max{
        if i<=4{std::println!("SCALE_ENROLL player={} phase=create",i);}
        // The two calls are separate transactions, and each uses a fresh Host.
        chain.invoke(|e,c,_|{
            let owner=address(e,&wallet(i));let name=std::format!("scale_{:07}",i);
            command_done(run_command(c,&owner,&WorldCmd::CreateCharacter(String::from_str(e,&name),Gender::Female)));
            create.observe(e);
        });
        if i<=4{std::println!("SCALE_ENROLL player={} phase=starter",i);}
        chain.invoke(|e,c,_|{
            let owner=address(e,&wallet(i));let role=match (i-1)%4{0=>Role::Farmer,1=>Role::Rancher,2=>Role::Chef,_=>Role::Craftsman};
            command_done(run_command(c,&owner,&WorldCmd::StartProfession(role)));
            starter.observe(e);
        });
        // Query the actual stored Player on enrollment, not a generated record.
        if i<=4{std::println!("SCALE_ENROLL player={} phase=read",i);}
        let size=chain.invoke(|e,c,_|{
            let p=c.player(&address(e,&wallet(i))).expect("registered player");
            assert_eq!(p.id,i);assert_eq!(p.coin,20);
            e.cost_estimate().budget().reset_default();
            p.to_xdr(e).len()
        });
        xdr_sum+=u128::from(size);
        if i%100==0{
            std::println!("SCALE_PROGRESS players={} seconds={:.3}",i,started.elapsed().as_secs_f64());
            std::io::stdout().flush().unwrap();
        }
        if !CHECKPOINTS.contains(&i){continue;}
        chain.invoke(|_,c,_|assert_eq!(c.stat(&1),u64::from(i)*20));
        chain.invoke(|_,c,_|assert_eq!(c.stat(&2),0));
        chain.invoke(|_,c,_|assert_eq!(c.stat(&3),u64::from(i)*20));
        chain.invoke(|e,c,_|{
            let pos=c.rank_position(&address(e,&wallet(i)),&Symbol::new(e,"Wealth"),&0).expect("ranked player");
            sample(e,i,"rank_position");assert_eq!(pos.participants,i);assert_eq!(pos.position,i);
        });
        chain.invoke(|e,_,rank|{
            let top=growhaven_ranking::RankingClient::new(e,rank).page(&Symbol::new(e,"Wealth"),&0,&0,&25);
            sample(e,i,"rank_top25");assert_eq!(top.len(),25);assert_eq!(top.get(0).unwrap().player_id,1);
        });
        chain.invoke(|e,_,rank|{
            let tail=growhaven_ranking::RankingClient::new(e,rank).page(&Symbol::new(e,"Wealth"),&0,&(i-25),&25);
            sample(e,i,"rank_tail25");assert_eq!(tail.get(24).unwrap().player_id,i);
        });
        create.report(i,"create");starter.report(i,"starter");
        let farmer=i-3;let rancher=i-2;let chef=i-1;let craftsman=i;
        chain.command(i,farmer,"farmer_plant",|e|WorldCmd::CropAction(CropAction::Plant,Symbol::new(e,"wheat")));
        chain.command(i,rancher,"rancher_water",|e|WorldCmd::AnimalAction(0,AnimalAction::Water,Symbol::new(e,"poultryFeed")));
        chain.command(i,rancher,"rancher_feed",|e|WorldCmd::AnimalAction(0,AnimalAction::Feed,Symbol::new(e,"poultryFeed")));
        chain.command(i,chef,"chef_start",|e|WorldCmd::U32Sym(OpU32Sym::StartJob,0,Symbol::new(e,"bread")));
        chain.command(i,craftsman,"craftsman_start",|e|WorldCmd::U32Sym(OpU32Sym::StartJob,0,Symbol::new(e,"parts")));
        chain.info.timestamp+=100;
        chain.command(i,farmer,"farmer_harvest",|e|WorldCmd::CropAction(CropAction::Harvest,Symbol::new(e,"wheat")));
        chain.command(i,rancher,"rancher_collect",|e|WorldCmd::AnimalAction(0,AnimalAction::Collect,Symbol::new(e,"poultryFeed")));
        chain.command(i,chef,"chef_collect",|_|WorldCmd::U32(OpU32::CollectJob,0));
        chain.command(i,craftsman,"craftsman_collect",|_|WorldCmd::U32(OpU32::CollectJob,0));
        let oid=chain.invoke(|e,c,_|{
            let id=crate::test::command_number(run_command(c,&address(e,&wallet(chef)),&WorldCmd::CreateOrder(Symbol::new(e,"wheat"),1,2,60,false)));
            sample(e,i,"order_create");id
        });
        chain.invoke(|e,c,_|{
            command_done(run_command(c,&address(e,&wallet(chef)),&WorldCmd::U32(OpU32::CancelOrder,oid)));
            sample(e,i,"order_cancel");
        });
        chain.invoke(|_,c,_|assert_eq!(c.stat(&3),u64::from(i)*20));
        std::println!("SCALE_CHECKPOINT players={} transactions_enrollment={} starter_player_xdr_total_bytes={} ledger_entries={} wall_seconds={:.3}",i,u64::from(i)*2,xdr_sum,chain.store.0.borrow().len(),started.elapsed().as_secs_f64());
        std::io::stdout().flush().unwrap();
    }
}
