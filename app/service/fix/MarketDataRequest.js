Ext.define('top.service.fix.MarketDataRequest', {

  statics: {
    outgoingSeqNum: 0,
  },
  subscibeCallback : null,
  send: function(symbol, exchange, serverUrl) {
    var me = this;
    me.symbol = symbol.Symbol;
    var secSes, sec;
    if (me.reqId) {
      me.unsubscribeSymbol()
    }
    if (symbol.security){

      me.fixWS = CONTROLLER.fix.getSession(symbol.security.server);
      sec = symbol;
      if (symbol.security[48] && symbol.security[22]) {
        startSend();
      } else {
        CONTROLLER.fix.getSecurityByKey(me.fixWS.getMarketKey(), symbol.Symbol).then(
            function (security) {
              symbol.security = security;
              startSend();
            });
      }
    } else {
      secSes = CONTROLLER.fix.getSessionAndSecurity(symbol, exchange, serverUrl);
      sec = secSes.security;
      me.fixWS = secSes.session;
      startSend();
   }

    function startSend() {
      var recordData = {};
      recordData.securityId = sec.security[48];
      recordData.securityIdSource = sec.security[22];
      recordData.Currency = sec.security[15];
      recordData.stockExchange = exchange || symbol.StockExchange || sec.security.exchange;
      recordData.security = sec.security;
      me.recordData = recordData;
      if (me.fixWS && me.fixWS.websocket && me.fixWS.websocket.readyState === 1){
        me.doSubscribe();
      } else {
        if (me.subscibeCallback) {
          if (me.fixWS  && me.fixWS.websocket) {
            Ext.defer(function() {
              if (me.fixWS && me.fixWS.websocket.readyState === 1) {
                me.doSubscribe();
              } else {
                me.subscibeCallback('Can\'t find session');
              }
            }, 1500);
          } else {
            me.subscibeCallback('Can\'t find session');
          }

        } else {
          CONTROLLER.showNotification('', 'FIX Server ' +(me.fixWS ? me.fixWS.sessionName : ''), 'Can\'t find session', 3000);
        }
      }



    }
  },

  doSubscribe: function () {
    var me = this;
  if (me.subscibeCallback) {
    me.fixWS.on('msg_W', me.handleWData, me);
    me.fixWS.on('msg_Y', me.handleYData, me);
  }
  me.subscribed = true;
  top.service.fix.MarketDataRequest.outgoingSeqNum++;
  me.reqId = { id: 'mdr_' + me.fixWS.sessionName + '_' + me.symbol + '_' + top.service.fix.MarketDataRequest.outgoingSeqNum,  server: me.fixWS.sessionName, symbol: me.symbol};
  console.log('$$$$$$$$$$$$$$$$$ DEPTH subscribe', me.reqId)
  var msg = {
    35: 'V',
    groupInstruments: [{146: 1},// instrument number
      {55: me.symbol},
      {48: me.recordData.security[48]},
      {22: me.recordData.security[22]}],
    262: me.reqId.id,
    263: 1,//FIX::SubscriptionRequestType_SNAPSHOTUPDATE
    264: 10, //Depth
    265: 0, //Fullrefresh
    266: 'Y',
    group2: [
      {267: 2},
      {269: 0},//Bid
      {269: 1}]//Offer
  }
  me.fixWS.send(msg);

},
  handleWData: function(data) {
    var me =this;
    if (data[262] ===  me.reqId.id) {
      me.subscibeCallback.call(me, data);
    }
  },
  handleYData: function(data) {
    var me = this;
    if (data[262] ===  me.reqId.id) {
      me.subscribed = false;
      me.fixWS.on('msg_8', me.onMessage, me);
      me.subscibeCallback.call(me, []);
    }
  },
  unsubscribeSymbol:function(){
   var me = this;
   if (!me.subscribed) {
     console.log('$$$$$$$$$$$$$$$$$ DEPTH unsubscribe msg_8', me.reqId.id)
     me.fixWS.un('msg_8', me.onMessage, me);
     return
   }
   console.log('$$$$$$$$$$$$$$$$$ DEPTH unsubscribe', me.reqId.id)
    var msg = {
      35: 'V',
     groupInstruments: [{146: 1},// instrument number
        {55: me.reqId.Symbol},
        {48: me.recordData.security[48]},
        {22: me.recordData.security[22]}],
      262: me.reqId.id,
      263: 2,//FIX::SubscriptionRequestType_SNAPSHOTUPDATE
      264: 10, //Depth
      265: 0, //Fullrefresh
      266: 'Y',
      group2: [
        {267: 2},
        {269: 0},//Bid
        {269: 1}]//Offer
    }
    me.fixWS.send(msg);


  },
  onMessage: function(msg, fix) {
    var me = this;
    var execType;
    if (msg[150]) {//ExecType
      execType = msg[150];
      if (execType == 8) {//8 = Rejected
        return;
      }
    }
    if (msg[39]) { //OrdStatus
      orderState = msg[39];
    }
      switch (orderState) {
        case 'A':
        case '6' :
        case 'E':
          return;
      }
      console.log("MARKET ",msg);
     if (msg[55] === me.symbol && !me.subscribed) {
       me.fixWS.un('msg_8', me.onMessage, me);
       console.log('RESUBSCRIBE DEPTH!!!!!!!!!!');
       me.doSubscribe();
     }
  },
  unsubscribe:function() {
    var me = this;
    if (me.fixWS) {
      if (me.reqId) {
        me.unsubscribeSymbol()
      }
        me.fixWS.un('msg_W', me.handleWData);
        me.fixWS.un('msg_Y', me.handleYData);
    }


  }


})
