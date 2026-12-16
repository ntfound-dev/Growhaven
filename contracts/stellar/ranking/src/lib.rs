#![no_std]
//! Growhaven derived leaderboard, separate WASM. No custody or gameplay writes.
use soroban_sdk::{contract,contractimpl,contracttype,contracterror,Address,Env,Symbol,Vec,TryFromVal,IntoVal,Val};
#[contracterror]
#[derive(Clone,Copy,Debug,Eq,PartialEq,PartialOrd,Ord)]
#[repr(u32)]
pub enum RankError{Arithmetic=6,InvalidQuantity=8,Unavailable=12}
#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
struct Node{owner:Address,id:u32,points:i64,left:u32,right:u32,height:u32,size:u32}
#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub struct RankRow{pub owner:Address,pub player_id:u32,pub points:i64}
#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub struct RankPosition{pub position:u32,pub points:i64,pub participants:u32}
#[contracttype]
#[derive(Clone)]
enum Key{RankRoot(Symbol,u64),RankNode(Symbol,u64,u32),RankFinal(Symbol,u64),RankWins(Symbol,Address)}
struct Tree<'a>{e:&'a Env,c:Symbol,p:u64}
fn touch(e:&Env,k:&Key){let t=518400u32.min(e.storage().max_ttl());if t>1{e.storage().persistent().extend_ttl(k,t/2,t);}}
fn get<T:TryFromVal<Env,Val>>(e:&Env,k:&Key)->Option<T>{let v=e.storage().persistent().get(k);if v.is_some(){touch(e,k);}v}
fn set<T:IntoVal<Env,Val>>(e:&Env,k:&Key,v:&T){e.storage().persistent().set(k,v);touch(e,k);}
fn earlier(a:&Node,b:&Node)->bool{a.points>b.points||(a.points==b.points&&a.id<b.id)}
impl Tree<'_>{
    fn key(&self,id:u32)->Key{Key::RankNode(self.c.clone(),self.p,id)}
    fn root_key(&self)->Key{Key::RankRoot(self.c.clone(),self.p)}
    fn root(&self)->u32{get(self.e,&self.root_key()).unwrap_or(0)}
    fn node(&self,id:u32)->Node{get(self.e,&self.key(id)).unwrap_or_else(||soroban_sdk::panic_with_error!(self.e,RankError::Arithmetic))}
    fn height(&self,id:u32)->u32{if id==0{0}else{self.node(id).height}}
    fn size(&self,id:u32)->u32{if id==0{0}else{self.node(id).size}}
    fn write(&self,n:&mut Node){n.height=1+self.height(n.left).max(self.height(n.right));n.size=1+self.size(n.left)+self.size(n.right);set(self.e,&self.key(n.id),n);}
    fn left(&self,mut n:Node)->u32{let mut r=self.node(n.right);n.right=r.left;self.write(&mut n);r.left=n.id;self.write(&mut r);r.id}
    fn right(&self,mut n:Node)->u32{let mut l=self.node(n.left);n.left=l.right;self.write(&mut n);l.right=n.id;self.write(&mut l);l.id}
    fn balance(&self,mut n:Node)->u32{
        let l=self.height(n.left);let r=self.height(n.right);
        if l>r+1{let x=self.node(n.left);if self.height(x.right)>self.height(x.left){n.left=self.left(x);}return self.right(n);}
        if r>l+1{let x=self.node(n.right);if self.height(x.left)>self.height(x.right){n.right=self.right(x);}return self.left(n);}
        self.write(&mut n);n.id
    }
    fn insert(&self,root:u32,k:&Node)->u32{
        if root==0{set(self.e,&self.key(k.id),k);return k.id;}
        let mut n=self.node(root);if earlier(k,&n){n.left=self.insert(n.left,k);}else{n.right=self.insert(n.right,k);}self.balance(n)
    }
    fn detach_min(&self,root:u32)->(u32,Node){
        let mut n=self.node(root);if n.left==0{return(n.right,n);}
        let (l,x)=self.detach_min(n.left);n.left=l;(self.balance(n),x)
    }
    fn remove(&self,root:u32,k:&Node)->u32{
        if root==0{soroban_sdk::panic_with_error!(self.e,RankError::Arithmetic);}
        let mut n=self.node(root);
        if n.id==k.id{
            if n.left==0{return n.right;}if n.right==0{return n.left;}
            let (r,mut next)=self.detach_min(n.right);next.left=n.left;next.right=r;return self.balance(next);
        }
        if earlier(k,&n){n.left=self.remove(n.left,k);}else{n.right=self.remove(n.right,k);}self.balance(n)
    }
    fn update(&self,owner:&Address,id:u32,points:i64){
        let mut root=self.root();
        if let Some(old)=get::<Node>(self.e,&self.key(id)){if old.points==points{return;}root=self.remove(root,&old);}
        let n=Node{owner:owner.clone(),id,points,left:0,right:0,height:1,size:1};
        root=self.insert(root,&n);set(self.e,&self.root_key(),&root);
    }
    fn at(&self,mut root:u32,mut index:u32)->Option<Node>{
        while root!=0{let n=self.node(root);let l=self.size(n.left);if index==l{return Some(n);}if index<l{root=n.left;}else{index-=l+1;root=n.right;}}None
    }
    fn position(&self,k:&Node)->u32{
        let mut root=self.root();let mut offset=0;
        while root!=0{let n=self.node(root);if n.id==k.id{return offset+self.size(n.left)+1;}
            if earlier(k,&n){root=n.left;}else{offset+=self.size(n.left)+1;root=n.right;}}
        0
    }
}
fn valid(e:&Env,c:&Symbol,p:u64)->bool{
    if *c==Symbol::new(e,"Wealth")||*c==Symbol::new(e,"AllTimeReferral"){return p==0;}
    ["Farmer","Rancher","Chef","Craftsman","WeeklyReferral","Community","WeeklyEarnings"].iter().any(|n|*c==Symbol::new(e,n))&&p<=e.ledger().timestamp()/604800
}
pub fn page(e:&Env,c:&Symbol,p:u64,offset:u32,limit:u32)->Result<Vec<RankRow>,RankError>{
    if !valid(e,c,p)||!(1..=25).contains(&limit){return Err(RankError::InvalidQuantity);}
    let t=Tree{e,c:c.clone(),p};let root=t.root();let end=offset.saturating_add(limit).min(t.size(root));let mut rows=Vec::new(e);
    for i in offset..end{let n=t.at(root,i).ok_or(RankError::Arithmetic)?;rows.push_back(RankRow{owner:n.owner,player_id:n.id,points:n.points});}Ok(rows)
}
pub fn position(e:&Env,o:&Address,id:u32,c:&Symbol,p:u64)->Option<RankPosition>{
    if !valid(e,c,p){return None;}let t=Tree{e,c:c.clone(),p};let n=get::<Node>(e,&t.key(id))?;
    if n.owner!=*o{return None;}Some(RankPosition{position:t.position(&n),points:n.points,participants:t.size(t.root())})
}

pub fn wins(e:&Env,o:&Address,c:&Symbol)->u32{get(e,&Key::RankWins(c.clone(),o.clone())).unwrap_or(0)}
pub fn finalize(e:&Env,c:&Symbol,w:u64)->Result<Option<RankRow>,RankError>{
    if !valid(e,c,w)||w>=e.ledger().timestamp()/604800||*c==Symbol::new(e,"Wealth")||*c==Symbol::new(e,"AllTimeReferral"){return Err(RankError::Unavailable);}
    let k=Key::RankFinal(c.clone(),w);
    if get::<bool>(e,&k).unwrap_or(false){return Err(RankError::Unavailable);}
    let t=Tree{e,c:c.clone(),p:w};let result=t.at(t.root(),0).filter(|n|n.points>0).map(|n|RankRow{owner:n.owner,player_id:n.id,points:n.points});
    if let Some(row)=&result{
        let n=wins(e,&row.owner,c).checked_add(1).ok_or(RankError::Arithmetic)?;
        set(e,&Key::RankWins(c.clone(),row.owner.clone()),&n);
    }
    set(e,&k,&true);Ok(result)
}



#[contracttype]
#[derive(Clone,Debug,Eq,PartialEq)]
pub struct RankScore{pub category:Symbol,pub period:u64,pub points:i64}
#[contracttype]
#[derive(Clone)]
enum Binding{RankWorld}
fn bound_world(e:&Env)->Address{
    e.storage().instance().get(&Binding::RankWorld).unwrap_or_else(||soroban_sdk::panic_with_error!(e,RankError::Unavailable))
}
#[contract]
pub struct Ranking;
#[contractimpl]
impl Ranking{
    pub fn __constructor(e:Env,world:Address){
        if world==e.current_contract_address(){soroban_sdk::panic_with_error!(&e,RankError::Unavailable);}
        e.storage().instance().set(&Binding::RankWorld,&world);
    }
    pub fn world(e:Env)->Address{bound_world(&e)}
    /// Only the bound World can supply scores. Existing player IDs cannot change owner within a category/period.
    pub fn sync(e:Env,owner:Address,id:u32,scores:Vec<RankScore>)->Result<(),RankError>{
        bound_world(&e).require_auth();
        if id==0||scores.is_empty()||scores.len()>4{return Err(RankError::InvalidQuantity);}
        let week=e.ledger().timestamp()/604800;
        for s in scores{
            if !valid(&e,&s.category,s.period)|| (s.category!=Symbol::new(&e,"Wealth")&&s.category!=Symbol::new(&e,"AllTimeReferral")&&s.period!=week){return Err(RankError::InvalidQuantity);}
            let t=Tree{e:&e,c:s.category,p:s.period};
            if let Some(n)=get::<Node>(&e,&t.key(id)){if n.owner!=owner{return Err(RankError::Unavailable);}}
            t.update(&owner,id,s.points);
        }Ok(())
    }
    pub fn page(e:Env,category:Symbol,period:u64,offset:u32,limit:u32)->Result<Vec<RankRow>,RankError>{page(&e,&category,period,offset,limit)}
    pub fn position(e:Env,owner:Address,id:u32,category:Symbol,period:u64)->Option<RankPosition>{position(&e,&owner,id,&category,period)}
    /// Permissionless finalization of an eligible past week; the final marker prevents duplicate wins.
    pub fn finalize(e:Env,category:Symbol,week:u64)->Result<Option<RankRow>,RankError>{finalize(&e,&category,week)}
    pub fn wins(e:Env,owner:Address,category:Symbol)->u32{wins(&e,&owner,&category)}
}
#[cfg(test)]
mod invariant_tests{
    use super::*;
    use soroban_sdk::testutils::Address as _;
    fn verify(nodes:&[Node;128],id:u32,lower:Option<&Node>,upper:Option<&Node>,depth:u32)->(u32,u32){
        if id==0{return(0,0);}
        assert!(depth<=16,"cycle or unbalanced AVL");
        let n=&nodes[(id-1) as usize];
        assert!(lower.is_none_or(|a|earlier(a,n)));
        assert!(upper.is_none_or(|b|earlier(n,b)));
        let (lh,ls)=verify(nodes,n.left,lower,Some(n),depth+1);
        let (rh,rs)=verify(nodes,n.right,Some(n),upper,depth+1);
        assert!(lh.abs_diff(rh)<=1);
        assert_eq!(n.height,1+lh.max(rh));
        assert_eq!(n.size,1+ls+rs);
        (n.height,n.size)
    }
    #[test]
    fn avl_128_entries_and_256_score_changes(){
        let e=Env::default();let id=e.register(Ranking,(Address::generate(&e),));
        let t=Tree{e:&e,c:Symbol::new(&e,"AuditRank"),p:0};
        let owners:[Address;128]=core::array::from_fn(|_|Address::generate(&e));
        let mut scores=[0i64;128];
        // Each update is a separate metered invocation. The entire tree is
        // inspected off-chain in the test, not traversed by a single call.
        for i in 0..128u32{
            scores[i as usize]=i64::from(i);
            e.as_contract(&id,||t.update(&owners[i as usize],i+1,i64::from(i)));
        }
        for round in 0..256u32{
            let i=(round*73)%128;let points=i64::from((round*41)%97)-48;
            scores[i as usize]=points;
            e.as_contract(&id,||t.update(&owners[i as usize],i+1,points));
            if round%64==63{
                let root=e.as_contract(&id,||t.root());
                let nodes:[Node;128]=core::array::from_fn(|j|e.as_contract(&id,||t.node(j as u32+1)));
                assert_eq!(verify(&nodes,root,None,None,0).1,128);
            }
        }
        let mut previous:Option<Node>=None;
        for i in 0..128u32{
            let n=e.as_contract(&id,||t.at(t.root(),i).unwrap());
            assert_eq!(n.points,scores[(n.id-1) as usize]);
            assert_eq!(n.owner,owners[(n.id-1) as usize]);
            assert_eq!(e.as_contract(&id,||t.position(&n)),i+1);
            if let Some(p)=previous{assert!(earlier(&p,&n));}
            previous=Some(n);
        }
        assert!(e.as_contract(&id,||t.at(t.root(),128)).is_none());
    }
}

#[cfg(test)]
mod auth_tests{
    use super::*;
    use soroban_sdk::testutils::Address as _;
    #[test]
    fn direct_wallet_cannot_write_scores(){
        let e=Env::default();let world=Address::generate(&e);
        let id=e.register(Ranking,(world.clone(),));let c=RankingClient::new(&e,&id);
        let attacker=Address::generate(&e);let category=Symbol::new(&e,"Wealth");
        let mut scores=Vec::new(&e);scores.push_back(RankScore{category:category.clone(),period:0,points:999});
        e.set_auths(&[]);
        assert!(c.try_sync(&attacker,&1,&scores).is_err());
        assert_eq!(c.world(),world);assert_eq!(c.page(&category,&0,&0,&25).len(),0);
    }
}
