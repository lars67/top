Ext.define('top.service.fix.MarketDataRequest', {

  outgoingSeqNum : 0,
  subscibeCallback : null,
  send: function(symbol, exchange, serverUrl) {
    var me = this;

    var secSes, sec;
    if (symbol.security){

      me.fixWS = CONTROLLER.fix.getSession(symbol.security.server);
      sec = symbol;
      if (symbol.security[48] && symbol.security[22]) {
        startSend();
      } else {
        CONTROLLER.fix.getSecurityByKey(me.fixWS.getMarketKey(symbol.security.exchange), symbol.Symbol).then(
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
      if (me.fixWS){//} && me.fixWS.connected){
        doSend();
      } else {
        if (me.subscibeCallback) {
          if (me.fixWS  && !me.fixWS.notStarted ) {
            Ext.defer(function() {
              if (me.fixWS && me.fixWS.connected) {
                doSend();
              } else {
                me.subscibeCallback('Can\'t find session');
              }
            }, 1000);
          } else {
            me.subscibeCallback('Can\'t find session');
          }

        } else {
          CONTROLLER.showNotification('', 'FIX Server ' +(me.fixWS ? me.fixWS.sessionName : ''), 'Can\'t find session', 3000);
        }
      }


      function doSend() {
        if (me.subscibeCallback) {
          me.fixWS.on('msg_W', me.subscibeCallback, me);
        }
        me.outgoingSeqNum++;
        var msg = {
          35: 'V',
          //100: recordData.stockExchange,

          groupInstruments: [{146: 1},// instrument number
            {55: symbol.Symbol},
            {48: recordData.security[48]},
            {22: recordData.security[22]}],
          262: 'mdr_' + me.fixWS.sessionName + '_' + me.outgoingSeqNum,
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
  unsubscribe:function() {
    var me = this;
    if (me.fixWS) {
        me.fixWS.un('msg_W', me.subscibeCallback);
    }


  }


})
