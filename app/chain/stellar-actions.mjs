// Player-facing command catalog for the deployed World ABI. Each argument is explicit.
const n=(label,value=0)=>({label,type:'u32',value});
const t=(label,value='')=>({label,type:'Symbol',value});
const a=label=>({label,type:'Address',value:''});
const u=(label,value=600)=>({label,type:'u64',value});
const e=(label,type,options)=>({label,type,options,value:options[0]});
const b=label=>({label,type:'bool',value:false});
const id=label=>n(label,1);
const choose=(label,options)=>e(label,'Symbol',options.split(' '));
const crops='wheat corn vegetables tomato cabbage carrot lettuce bellPepper pumpkin herbal coffee grass flower fiber';
const meals='bread breakfast soup pancake omelette tomatoSoup cabbageRolls carrotSoup gardenSalad stuffedPepper pumpkinPie cornSoup pizza sandwich mineralWater freshMilk carrotJuice tomatoJuice vegetableSmoothie pumpkinMilkshake cornMilk herbalTea coffeeDrink honeyDrink';
const goods='tool parts fence furniture plank ironIngot cloth leatherStrap henTrough cowTrough cafeTable';
const tools='hoe sickle wateringCan sprayer irrigationKit milkBucket eggBasket manureShovel beeSmoker honeyExtractor chefKnife cookingPot oven blender coffeeMachine hammer saw anvil';
const crop=e('Care','CropAction',['Plant','Water','Fertilize','Harvest','Spray','Treat','HarvestStraw']);
const animal=e('Care','AnimalAction',['Water','Feed','Collect','Manure','Clean','Treat']);
const species=choose('Animal','hen cow');
const marketSpecies=choose('Facility','hen cow beeColony');
const row=(operation,label,...fields)=>({operation,label,fields});
const read=(operation,label,...fields)=>({...row(operation,label,...fields),read:true});
const group=(id,label,roles,rows)=>({id,label,roles,rows});
export const groups=[
 group('home','Home & care',null,[
  row('recover','Rest, drink or eat',e('Activity','Recovery',['Rest','Sleep','Drink','EmergencyMeal','Bread','Egg','Milk'])),
  row('eat_meal','Eat a meal',choose('Meal',meals)),row('expand_facility','Expand workplace')
 ]),
 group('field','Fields',['Farmer'],[
  row('buy_seed','Buy starter seeds',n('Quantity',1)),row('crop_action','Care for starter crop',crop,choose('Crop',crops)),
  row('field_action','Care for expanded field',n('Field slot'),crop,choose('Crop',crops)),
  row('field_batch','Care for up to three fields',n('Plot mask',1),crop,choose('Crop',crops)),
  row('refill_water','Refill watering can'),row('expand_land','Expand farmland'),
  read('field_environment','Inspect field',n('Field slot')),read('weather','Check weather')
 ]),
 group('barn','Animal care',['Rancher'],[
  row('animal_action','Care for animal',n('Animal slot'),animal,choose('Feed','poultryFeed hay cattleFeed')),
  row('buy_animal','Buy animal',species),row('buy_breeding_male','Buy breeding male',species),row('ranch_expand','Expand animal housing',marketSpecies),
  row('start_breeding','Start breeding',id('Mother NFT ID'),id('Father NFT ID')),row('finish_breeding','Finish breeding',species),
  row('refill_trough','Refill trough',species,n('Water quantity',1)),read('ranch_capacity','Inspect animal capacity',marketSpecies)
 ]),
 group('apiary','Apiary',['Rancher'],[
  row('buy_hive','Buy hive'),row('buy_colony','Buy colony'),row('assign_colony','Assign colony to hive',id('Colony NFT ID'),id('Hive NFT ID')),
  row('unassign_colony','Unassign colony',id('Colony NFT ID')),row('apiary_water','Refill apiary water',n('Quantity',1)),
  row('bee_action','Care for bees',id('Colony NFT ID'),e('Care','BeeAction',['Feed','Honey','Wax','Water','Supplement','Clean','Smoke','Treat','Queen'])),
  row('split_colony','Split colony',id('Colony NFT ID'),id('Empty hive NFT ID'))
 ]),
 group('feed','Feed & compost',['Rancher'],[
  row('start_feed','Prepare feed',choose('Feed','hay poultryFeed cattleFeed'),n('Batches',1)),row('collect_feed','Collect feed'),
  row('start_compost','Prepare compost',n('Hen manure',1),n('Cow manure')),row('collect_compost','Collect compost')
 ]),
 ...[['prep','Prep table','chefKnife','omelette gardenSalad sandwich'],['stove','Stove','cookingPot','soup tomatoSoup cabbageRolls carrotSoup stuffedPepper cornSoup cornMilk herbalTea'],['oven','Oven','oven','bread breakfast pancake pumpkinPie pizza'],['drinks','Drinks counter','blender','mineralWater freshMilk carrotJuice tomatoJuice vegetableSmoothie pumpkinMilkshake coffeeDrink honeyDrink']].map(([key,label,tool,recipes])=>group(key,label,['Chef'],[
  row('start_job','Prepare recipe',n('Job slot'),choose('Recipe',recipes)),row('collect_job','Collect prepared recipe',n('Job slot')),
  row('start_job_batch','Prepare up to three recipes',n('Slot mask',1),choose('Recipe',recipes)),row('finish_job_batch','Collect up to three jobs',n('Slot mask',1)),
  read('recipe_terms','Recipe ingredients',choose('Recipe',recipes)),...(key==='drinks'?[row('gather_kitchen_water','Gather kitchen water')]:[])
 ])),
 group('pantry','Pantry',['Chef'],[row('upgrade_warehouse','Upgrade warehouse'),read('npc_quote','Check ingredient price',t('Item','wheat')),row('npc_buy','Buy ingredients',t('Item','wheat'),n('Quantity',1),n('Quoted unit price'))]),
 group('cafe','Café',['Chef'],[
  row('cafe_open','Open or close café',b('Open café')),row('cafe_menu','Set menu price',choose('Meal',meals),n('Price in Coin',1)),
  row('cafe_queue','Queue customer',choose('Meal',meals),n('Agreed price',1)),row('cafe_serve','Serve customer',id('Queue ID')),row('cafe_cancel','Cancel customer',id('Queue ID')),read('cafe_seats','Inspect seats')
 ]),
 group('workshop','Workshop',['Craftsman'],[
  row('start_job','Start crafting',n('Job slot'),choose('Product',goods)),row('collect_job','Collect crafted goods',n('Job slot')),
  row('start_job_batch','Craft up to three goods',n('Slot mask',1),choose('Product',goods)),row('finish_job_batch','Collect up to three crafts',n('Slot mask',1)),
  row('gather_wood','Gather wood'),
  read('recipe_terms','Material requirements',choose('Product',goods)),row('craft_equipment','Craft equipment',n('Job slot'),choose('Equipment',tools)),
  row('finish_equipment','Collect equipment NFT',n('Job slot')),read('equipment_recipe','Equipment materials',choose('Equipment',tools)),
  row('finish_fence','Collect fence NFT',n('Job slot')),row('set_repair_price','Set repair price',n('Coin price',1))
 ]),
 group('equipment','Equipment & fixtures',null,[
  row('repair_equipment','Repair owned equipment',id('Tool NFT ID')),
  row('equip_tool','Equip professional tool',id('Tool NFT ID')),row('unequip_tool','Unequip professional tool',id('Tool NFT ID')),
  read('tool_equipped','Inspect equipped tools'),
  row('install_workshop','Install or remove fixture',choose('Fixture','henTrough cowTrough cafeTable'),b('Install')),
  row('place_lamp','Place lamp',id('Lamp NFT ID'),choose('Area','plot coop barn apiary kitchen workshop'),n('Slot')),
  row('remove_lamp','Store lamp',id('Lamp NFT ID')),read('lamp','Inspect owned lamp'),
  row('install_fence','Install fence',id('Fence NFT ID'),n('Field slot')),row('remove_fence','Remove fence',id('Fence NFT ID'),n('Field slot')),
  read('repair_quote','Get repair offer',a('Craftsman address'),id('Tool NFT ID')),
  row('buy_repair','Buy repair service',a('Craftsman address'),id('Tool NFT ID'),n('Quoted price',1),n('Quote nonce'),n('Quoted uses'))
 ]),
 group('market','Village market',null,[
  row('npc_buy','Buy from NPC',t('Item','seed'),n('Quantity',1),n('Quoted unit price')),
  row('npc_sell','Sell to NPC',t('Item','wheat'),n('Quantity',1),n('Quoted unit price')),
  read('npc_quote','Check NPC prices',t('Item','wheat')),
  row('cafe_buy','Buy meal from chef',a('Chef address'),choose('Meal',meals),n('Agreed price',1)),
  row('cafe_dine','Dine at café',a('Chef address'),choose('Meal',meals),n('Agreed price',1))
 ]),
 group('orders','Orders & barter',null,[
  row('create_order','Post order',t('Item','wheat'),n('Quantity',1),n('Total reward',2),u('Duration in seconds'),b('Workshop order')),
  read('order','Inspect order',id('Order ID')),row('accept_order','Accept order',id('Order ID')),row('deliver_order','Deliver order',id('Order ID')),
  row('release_order','Release accepted order',id('Order ID')),row('cancel_order','Cancel own order',id('Order ID')),
  row('create_barter','Post barter',t('Offer item','wheat'),t('Requested item','eggs'),n('Offer quantity',1),n('Requested quantity',1),u('Duration in seconds')),
  read('barter','Inspect barter',id('Barter ID')),row('accept_barter','Accept barter',id('Barter ID')),row('cancel_barter','Cancel own barter',id('Barter ID'))
 ]),
 group('assets','NFT & wardrobe',null,[
  read('asset','Inspect NFT',id('NFT ID')),read('owner_of','Check NFT owner',id('NFT ID')),read('nft_listing','Inspect listing',id('NFT ID')),
  row('list_nft','List NFT for Coin',id('NFT ID'),n('Coin price',1),u('Duration in seconds')),
  row('buy_nft','Buy listed NFT',id('NFT ID'),n('Listing nonce'),n('Agreed Coin price',1)),row('cancel_nft','Cancel listing',id('NFT ID'),n('Listing nonce')),
  read('wardrobe','View wardrobe'),row('equip_cosmetic','Equip cosmetic',id('Cosmetic NFT ID')),row('unequip_cosmetic','Unequip cosmetic slot',n('Slot')),row('reset_wardrobe','Reset wardrobe')
 ]),
 group('quests','Quest board & rankings',null,[
  read('daily_request','Today’s request'),row('complete_daily','Complete daily request',u('Day from request',0),t('Requested item','wheat')),
  read('daily_entry','Check daily reward',u('Day',0)),row('claim_daily','Claim daily reward',u('Day',0)),
  read('rank_position','Your rank',choose('Category','Wealth'),u('Period',0)),read('leaderboard','Wealth leaderboard',choose('Category','Wealth'),u('Period',0),n('Offset'),n('Limit',10)),
  read('referral','Your referral code'),read('referral_history','Your invitations',n('Cursor'),n('Limit',10)),
  row('qualify_referral','Qualify invitation'),row('claim_referral_cosmetic','Claim referral cosmetic',choose('Cosmetic','referral_banner referral_crest')),
  row('complete_season','Complete seasonal quest')
 ]),
 group('warehouse','Warehouse',null,[
  row('upgrade_warehouse','Upgrade warehouse'),read('asset','Inspect equipment NFT',id('NFT ID')),
  row('repair_equipment','Repair owned equipment',id('Tool NFT ID')),
  row('rename_character','Rename character',{label:'Username',type:'String',value:''}),
  row('discard_stock','Discard stock',t('Item','wheat'),n('Quantity',1)),
  row('recover_capital','Recover one seed'),
  row('leisure','Leisure recovery',choose('Activity','townFeed relax')),
  row('set_visit','Allow village visits',b('Allowed')),
  row('place_furniture','Place or remove furniture',n('Slot',0),b('Place'))
 ]),
 group('vehicles','Farm cart',null,[
  row('craft_vehicle','Craft farm cart'),row('repair_vehicle','Repair farm cart'),
  read('vehicle','Inspect farm cart')
 ]),
 group('grow','GROW market',null,[
  row('stake_grow','Stake GROW',{label:'GROW amount',type:'i128',value:10000000}),
  row('claim_stake_daily','Claim daily stake reward',u('Day',0)),
  row('list_grow_commodity','List goods for GROW',t('Item','wheat'),n('Quantity',1),{label:'GROW amount',type:'i128',value:1000000},u('Duration in seconds')),
  row('buy_grow_commodity','Buy listed goods',id('Listing ID'),a('Seller address'),t('Item','wheat'),n('Quantity',1),{label:'GROW amount',type:'i128',value:1000000},u('Deadline',0)),
  row('cancel_grow_commodity','Cancel goods listing',id('Listing ID')),row('expire_grow_commodity','Expire goods listing',id('Listing ID')),
  row('create_grow_order','Post GROW order',t('Item','wheat'),n('Quantity',1),{label:'GROW amount',type:'i128',value:1000000},u('Duration in seconds'),b('Workshop order')),
  row('accept_grow_order','Accept GROW order',id('Order ID')),row('deliver_grow_order','Deliver GROW order',id('Order ID')),
  row('release_grow_order','Release GROW order',id('Order ID')),row('cancel_grow_order','Cancel GROW order',id('Order ID')),
  row('expire_grow_order','Expire GROW order',id('Order ID')),
  row('set_grow_offer','Publish GROW service offer',t('Item','bread'),{label:'GROW amount',type:'i128',value:1000000},u('Duration in seconds')),
  row('buy_grow_cafe','Buy GROW meal',a('Chef address'),choose('Meal',meals),b('Dine in'),{label:'GROW amount',type:'i128',value:1000000},u('Deadline',0),{label:'Revision',type:'u64',value:1}),
  row('buy_grow_repair','Buy GROW repair',a('Craftsman address'),id('Tool NFT ID'),n('Quoted uses',1),{label:'GROW amount',type:'i128',value:1000000},u('Deadline',0),{label:'Revision',type:'u64',value:1}),
  row('list_grow_nft','List NFT for GROW',id('NFT ID'),{label:'GROW amount',type:'i128',value:1000000},u('Duration in seconds')),
  row('buy_grow_nft','Buy GROW NFT',id('NFT ID'),n('Listing nonce'),{label:'GROW amount',type:'i128',value:1000000}),
  read('grow_listing','Inspect GROW listing',id('Listing ID')),read('grow_order','Inspect GROW order',id('Order ID')),
  read('grow_offer','Inspect GROW offer',a('Provider address'),t('Item','bread'))
 ])
];
export const groupsFor=role=>groups.filter(g=>!g.roles||g.roles.includes(role)).map(g=>{
 if(g.id==='home'&&!['Chef','Craftsman'].includes(role))return {...g,rows:g.rows.filter(r=>r.operation!=='expand_facility')};
 if(g.id==='equipment')return {...g,rows:g.rows.filter(r=>r.operation!=='install_workshop'||['Chef','Rancher'].includes(role)).map(r=>r.operation==='install_workshop'?{...r,fields:[choose('Fixture',role==='Chef'?'cafeTable':'henTrough cowTrough'),r.fields[1]]}:r)};
 return g;
});
export const actorReads=new Set(['field_environment','ranch_capacity','cafe_seats','lamp','wardrobe','daily_request','daily_entry','rank_position','referral','referral_history','tool_equipped','vehicle']);
export const disabledCommands=['convert_coin','buy_cosmetic_pack','buy_productive_pack'];
