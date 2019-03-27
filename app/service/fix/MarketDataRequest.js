Ext.define('top.service.fix.MarketDataRequest', {

  statics: {
    outgoingSeqNum: 0,
  },
  subscibeCallback : null,
  send: function(symbol, exchange, serverUrl) {
    var me = this;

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
        doSend();
      } else {
        if (me.subscibeCallback) {
          if (me.fixWS  && me.fixWS.websocket) {
            Ext.defer(function() {
              if (me.fixWS && me.fixWS.websocket.readyState === 1) {
                doSend();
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


      function doSend() {
        if (me.subscibeCallback) {
          me.fixWS.on('msg_W', me.handleWData, me);
          me.fixWS.on('msg_Y', me.handleYData, me);
        }

        top.service.fix.MarketDataRequest.outgoingSeqNum++;
        me.reqId = { id: 'mdr_' + me.fixWS.sessionName + '_' + symbol.Symbol + '_' + top.service.fix.MarketDataRequest.outgoingSeqNum,  server: me.fixWS.sessionName, symbol: symbol.Symbol};
        console.log('$$$$$$$$$$$$$$$$$ DEPTH subscribe', me.reqId)
        var msg = {
          35: 'V',
           groupInstruments: [{146: 1},// instrument number
            {55: symbol.Symbol},
            {48: recordData.security[48]},
            {22: recordData.security[22]}],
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

      }
    }
  },

  handleWData: function(data) {
    var me =this;
    if (data[262] ===  me.reqId.id) {
      me.subscibeCallback.call(me, data);
    }
  },
  handleYData: function(data) {
    var me =this;
    if (data[262] ===  me.reqId.id) {
      me.subscibeCallback.call(me, []);
    }
  },
  unsubscribeSymbol:function(){
   var me = this;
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
