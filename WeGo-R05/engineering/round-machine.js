// XState research-only model. All actors and receipts are synthetic.
(function(root){
 const X=root.XState;
 if(!X)throw Error('XState not loaded');
 const ready=c=>c.members===4&&c.confirmed===4&&c.payments===4&&c.receiptRevision===c.revision&&c.receiptUntil>c.now&&!c.refunded;
 const update=X.assign(({context,event})=>{
   switch(event.type){
    case 'CONFIRM_ALL': return {members:4,confirmed:4,payments:4};
    case 'RECEIPT': return {receiptRevision:context.revision,receiptUntil:context.now+120};
    case 'CHANGE': return {revision:context.revision+1,confirmed:0,payments:0,receiptRevision:null,receiptUntil:0,arrived:false,stamp:false,mutual:false};
    case 'TICK': return {now:context.now+(event.seconds||0)};
    case 'ARRIVE': return {arrived:true};
    case 'STAMP': return {stamp:true};
    case 'MUTUAL': return {mutual:true};
    case 'REFUND': return {refunded:true,receiptRevision:null,receiptUntil:0};
    default:return {};
   }
 });
 const machine=X.createMachine({
  id:'wego_round',initial:'draft',context:{revision:1,members:0,confirmed:0,payments:0,receiptRevision:null,receiptUntil:0,now:0,refunded:false,arrived:false,stamp:false,mutual:false},
  states:{
   draft:{on:{CONFIRM_ALL:{target:'waiting',actions:update}}},
   waiting:{on:{RECEIPT:{target:'ready',guard:({context})=>context.members===4&&context.confirmed===4&&context.payments===4&&!context.refunded,actions:update},REFUND:{target:'refunded',actions:update},CHANGE:{target:'waiting',actions:update},CONFIRM_ALL:{actions:update}}},
   ready:{on:{CHANGE:{target:'waiting',actions:update},REFUND:{target:'refunded',actions:update},TICK:{target:'waiting',guard:({context,event})=>context.now+(event.seconds||0)>=context.receiptUntil,actions:update},ARRIVE:{target:'arrived',guard:({context})=>ready(context),actions:update}}},
   arrived:{on:{STAMP:{guard:({context})=>context.arrived,actions:update},MUTUAL:{guard:({context})=>context.arrived,actions:update}}},
   refunded:{type:'final'}
  }
 });
 root.WeGoRoundLab={create:()=>X.createActor(machine).start(),canDepart:s=>s.matches('ready')&&ready(s.context)};
})(globalThis);
