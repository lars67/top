Ext.define('top.service.fix.MarketDataRequest', {

  outgoingSeqNum : 0,
  subscibeCallback : null,
  send: function(symbol, exchange, serverUrl) {
    var me = this;

    var sec;
    if (symbol.security){
      sec = symbol;
      me.fixWS = CONTROLLER.fix.getSession(symbol.security.server);
    } else {
      secSes = CONTROLLER.fix.getSessionAndSecurity(symbol, exchange, serverUrl),
      sec = secSes.security;
      me.fixWS = secSes.session;
    }

    var recordData = {};
    recordData.securityId = sec.security[48];
    recordData.securityIdSource = sec.security[22];
    recordData.Currency = sec.security[15];
    recordData.stockExchange = exchange || symbol.StockExchange;
    recordData.security = sec.security;
    doSend();



    function doSend(){
      if (me.subscibeCallback){
        me.fixWS.on('msg_W', me.subscibeCallback, me);
      }
      me.outgoingSeqNum++;
      var msg = {
        35: 'V',
        100: recordData.stockExchange,
        groupInstruments: [{146: 1},// instrument number
          {48: recordData.security[48]},
          {22: recordData.security[22]}],
        262: 'mdr_'+ recordData.stockExchange+ '_' + me.outgoingSeqNum ,
        263: 1,//FIX::SubscriptionRequestType_SNAPSHOTUPDATE
        264: 10, //Depth
        265: 0, //Fullrefresh
        266: 'Y',
        group2: [
          {267: 2},
          {   269: 0},//Bid
          {269: 1 }]//Offer
      }
      me.fixWS.send(msg);

    }

  },
  unsubscribe:function() {
    var me = this;
    me.fixWS.un('msg_W', me.subscibeCallback)

  }


})
