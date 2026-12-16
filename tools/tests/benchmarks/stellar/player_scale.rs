//! Native scale benchmark. Uses real World and module entrypoints with mock
//! authorization, not a production transaction or a generated player record.
extern crate std;
use crate::*;
use crate::test::{command_done,register_world,run_command};
use soroban_sdk::{testutils::{Address as _,EnvTestConfig,Ledger},xdr::ToXdr};
use std::{io::Write,time::Instant};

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
#[test]
#[ignore = "long-running scale benchmark; run explicitly"]
fn stellar_player_scale(){
    let max=std::env::var("BENCHMARK_PLAYERS").ok().map(|x|x.parse::<u32>().expect("invalid population")).unwrap_or(1_000);
    assert!(CHECKPOINTS.contains(&max),"unsupported benchmark population");
    let mut config=EnvTestConfig::default();config.capture_snapshot_at_drop=false;
    let e=Env::new_with_config(config);
    // Disable test-host diagnostic tracing only. Long workloads otherwise
    // accumulate diagnostic events; actual invocation limits remain enabled.
    e.host().set_diagnostic_level(Default::default()).expect("disable diagnostic tracing");
    e.mock_all_auths();e.ledger().set_timestamp(1000);
    let world=register_world(&e,StakeConfig::Disabled,ReviewConfig::Disabled);
    let c=WorldClient::new(&e,&world);
    let rank=growhaven_ranking::RankingClient::new(&e,&c.contract_addr(&3));
    let wealth=Symbol::new(&e,"Wealth");
    let started=Instant::now();
    let mut create=Totals::default();let mut starter=Totals::default();
    let mut recent:std::vec::Vec<Address>=std::vec::Vec::with_capacity(4);
    let mut xdr_sum=0u128;
    for i in 1..=max{
        let owner=Address::generate(&e);
        let role=match (i-1)%4{0=>Role::Farmer,1=>Role::Rancher,2=>Role::Chef,_=>Role::Craftsman};
        let name=std::format!("scale_{:07}",i);
        command_done(run_command(&c,&owner,&WorldCmd::CreateCharacter(String::from_str(&e,&name),Gender::Female)));
        create.observe(&e);
        command_done(run_command(&c,&owner,&WorldCmd::StartProfession(role)));
        starter.observe(&e);
        let p=c.player(&owner).expect("registered player");
        // XDR measurement is off-contract harness work; start it with a fresh
        // default budget rather than charging it to the preceding invocation.
        e.cost_estimate().budget().reset_default();
        assert_eq!(p.id,i);assert_eq!(p.coin,20);
        xdr_sum+=u128::from(p.to_xdr(&e).len());
        e.cost_estimate().budget().reset_default();
        if (i-1)%4==0{recent.clear();}
        recent.push(owner);
        if i%100==0{
            std::println!("SCALE_PROGRESS players={} seconds={:.3}",i,started.elapsed().as_secs_f64());
            std::io::stdout().flush().unwrap();
        }
        if CHECKPOINTS.contains(&i){
            assert_eq!(c.stat(&1),u64::from(i)*20);
            assert_eq!(c.stat(&2),0);
            assert_eq!(c.stat(&3),u64::from(i)*20);
            let last=recent.last().unwrap();
            let pos=c.rank_position(last,&wealth,&0).expect("ranked player");
            sample(&e,i,"rank_position");
            assert_eq!(pos.participants,i);assert_eq!(pos.position,i);
            let top=rank.page(&wealth,&0,&0,&25);
            sample(&e,i,"rank_top25");
            assert_eq!(top.len(),25);assert_eq!(top.get(0).unwrap().player_id,1);
            let tail=rank.page(&wealth,&0,&(i-25),&25);
            sample(&e,i,"rank_tail25");
            assert_eq!(tail.get(24).unwrap().player_id,i);
            create.report(i,"create");starter.report(i,"starter");
            // Exercise production and a two-party trade at the exact checkpoint
            // on fresh accounts without carrying stock into the next sample.
            // Keep balances equal by not spending/minting Coin in these probes.
            let farmer=&recent[0];let rancher=&recent[1];let chef=&recent[2];let craftsman=&recent[3];
            let wheat=Symbol::new(&e,"wheat");let feed=Symbol::new(&e,"poultryFeed");let bread=Symbol::new(&e,"bread");let parts=Symbol::new(&e,"parts");
            command_done(run_command(&c,farmer,&WorldCmd::CropAction(CropAction::Plant,wheat.clone())));sample(&e,i,"farmer_plant");
            command_done(run_command(&c,rancher,&WorldCmd::AnimalAction(0,AnimalAction::Water,feed.clone())));
            command_done(run_command(&c,rancher,&WorldCmd::AnimalAction(0,AnimalAction::Feed,feed.clone())));sample(&e,i,"rancher_feed");
            command_done(run_command(&c,chef,&WorldCmd::U32Sym(OpU32Sym::StartJob,0,bread)));sample(&e,i,"chef_start");
            command_done(run_command(&c,craftsman,&WorldCmd::U32Sym(OpU32Sym::StartJob,0,parts)));sample(&e,i,"craftsman_start");
            let now=e.ledger().timestamp();e.ledger().set_timestamp(now+100);
            command_done(run_command(&c,farmer,&WorldCmd::CropAction(CropAction::Harvest,wheat)));sample(&e,i,"farmer_harvest");
            command_done(run_command(&c,rancher,&WorldCmd::AnimalAction(0,AnimalAction::Collect,feed)));sample(&e,i,"rancher_collect");
            command_done(run_command(&c,chef,&WorldCmd::U32(OpU32::CollectJob,0)));sample(&e,i,"chef_collect");
            command_done(run_command(&c,craftsman,&WorldCmd::U32(OpU32::CollectJob,0)));sample(&e,i,"craftsman_collect");
            // Reserve then cancel an order, exercising both modules without
            // changing Wealth ordering needed at later checkpoints.
            let oid=crate::test::command_number(run_command(&c,chef,&WorldCmd::CreateOrder(Symbol::new(&e,"wheat"),1,2,60,false)));
            sample(&e,i,"order_create");
            command_done(run_command(&c,chef,&WorldCmd::U32(OpU32::CancelOrder,oid)));sample(&e,i,"order_cancel");
            assert_eq!(c.stat(&3),u64::from(i)*20);
            std::println!("SCALE_CHECKPOINT players={} transactions_enrollment={} starter_player_xdr_total_bytes={} wall_seconds={:.3}",i,u64::from(i)*2,xdr_sum,started.elapsed().as_secs_f64());
            std::io::stdout().flush().unwrap();
        }
    }
}
