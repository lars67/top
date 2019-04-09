Ext.define('top.service.fix.OrdersData', {
  extend: 'Ext.util.Observable',
  requires: [
    'top.service.fix.FindSecurity'
  ],
  outgoingSeqNum : 0,
  subscibeCallback : null,
  sessions : [],
  addOrders : true,
  addTrades : false,
  mapOrderFields : {
    55: "Symbol",
    37: "NO",
    39: "State",
    54: "Side",
    40: "Type",
    38: "Qty",
    44: "Price",
    56: "Client",
    30: "Market",
    14: "Filled",
    60: "TransactTime"
  },

constructor : function(config){
    this.callParent(arguments);
    var me = this;

  },

  reload: function(){
    var me = this;
    me.fireEvent('order', {clear:true});
    me.fireEvent('trade', {clear:true});
    me.load(true);
  },

  load: function(checkConnection){
    var me = this;
    me.tryLoadSession = false;
    CONTROLLER.fix.sessions.forEach(function(fixWS){
      if((checkConnection && fixWS.connected) || !checkConnection){
        if (fixWS.fixServer.active) {
          me.tryLoadSession = true;
          me.loadSession(fixWS);
        }
      }
    });
    Ext.defer( function(){
      me.checkAllMarketsLoaded();
      if(!me.tryLoadSession) {
        console.log('fix sessions not active... stop search orders');
      }
    }, 300);
 },

  loadSession: function(fixWS){
    var me = this;
      fixWS.on('msg_8', me.onMessage, me);
      fixWS.on('msg_9', me.onOrderRejected, me);
      fixWS.on('msg_AE', me.onTradeCaptureReport, me);
      fixWS.on('msg_AR', me.onTradeCaptureReportAck, me);
      fixWS.on('msg_3', me.onReject, me);

    var session = {markets:{}, fix:fixWS};
      me.sessions.push(session);
      me.prepareMarkets(session);
  },

  closeSession: function(fixWS) {
    var me = this;
    me.unsubscribe(fixWS);
    var removedSession = _.find(me.sessions, function(f) {
      return f.sessionName == fixWS.sessionName});
    if (removedSession) {
      me.sessions = _.without(me.sessions, removedSession);
    }
  },

  prepareMarkets: function(session, dateFrom){
    var me = this;
   // SETTINGS.fix.markets.forEach(function (m) {
      session.markets = {data: [], loaded: false, trades: []};
      me.requestOrder({}, session);
      me.requestTrade(dateFrom ? {580: 1, from: [{75: dateFrom}]} : {}, session);
    //})
  },

  toLog:function(s){
    console.log('ORDERS: '+s);
  },

  getOrderTrades: function(addOrders, addTrades, fromDate){
    var me= this;
    me.addOrders = addOrders;
    me.addTrades = addTrades;
    if (me.fromDate !== fromDate) {
      me.fromDate = fromDate
      me.prepareMarkets(me.sessions[0], fromDate)
    }
    me.isAll = me.addOrders && me.addTrades;
    me.getOrdersDeferer = new  Ext.Deferred();
    me.checkAllMarketsLoaded()
    return me.getOrdersDeferer.promise;
  },

  returnAllOrders : function (){
      var me = this,
          orders = [];
      me.sessions.forEach(function(session){
        if (me.addOrders) {
            orders.push.apply(orders, session.markets.data);
        }
        if (me.addTrades) {
            orders.push.apply(orders, session.markets.trades);
        }
      });
      me.getOrdersDeferer.resolve(orders);
  },


requestOrder: function(par, session) { //OrderMassStatusRequest
    this.outgoingSeqNum++;
    this.orderReqId =  'af_'+ session.fix.sessionName+ '_' + this.outgoingSeqNum;
    var msg = {
      35:  'AF',
      584: this.orderReqId,
      585: 7
    }
    Ext.apply(msg,par);
    session.fix.send(msg);

  },
  requestTrade: function(par, session) { //OrderMassStatusRequest
    this.outgoingSeqNum++;
    if (this.tradeReqId) {
      console.log('UNNNNNNNNNNNNNNNNNNSUB')
      var msg = {
        35:  'AD',
        568: this.tradeReqId,
        263: 2,//SNAPSHOT PLUS UPDATES
        569: 0,
      }
      session.fix.send(msg);
    }
    this.tradeReqId = 'ad_'+ session.fix.sessionName+ '_' + this.outgoingSeqNum;
    var msg = {
      35:  'AD',
      568: this.tradeReqId,
      263: 1,//SNAPSHOT PLUS UPDATES
      569: 0,
      //571: this.tradeReqId
     //580: 1,
     //dates: [{75: '20190404'}]
    }
    Ext.apply(msg,par);
    session.fix.send(msg);
  /*  this.outgoingSeqNum++;
    msgAsk = {
     // 30: par[100], //market
      35: 'AQ',
      263: 1, //snapshot & updates
      568: 'ad_'+ session.fix.sessionName+ '_' + this.outgoingSeqNum,
      569: 1, //MATCHED TRADES MATCHING CRITERIA PROVIDED ON REQUEST
      749: 0,
      750: 1 //Completed
    }
*/
  },

  onMessage:function(mes, fix){
    var me = this;
    console.log("%j",mes);
   if(mes[584]) { //MassStatusReqID
      me.onOrderMassStatusRequest(mes, fix);
    } else {
      me.onExecutionReport(mes, fix);
    }
  },

  findSession:function(fix){
    return _.find(this.sessions, function(s){ return s.fix == fix})
  },

  mapsOrderFields:function(msg) {
    var me = this,
        msgms = Object.assign({},msg);
    for (mapTag in me.mapOrderFields){
      msgms[me.mapOrderFields[mapTag]] = msg[mapTag];
    }
    return msgms;
  },

  onOrderRejected:function(msg, fix){
    var me = this;
    var exDestination = msg[30];//LastMkt;
    var orderID = msg[37];//OrderID
    var session = me.findSession(fix);
    var order = _.find(session.markets.data, function(o) {
      return o[37]==orderID;
    })
    if(order){
      Ext.apply(order, me.mapsOrderFields(msg));
      me.fireEvent('order', {msg:msg});
    }

  },

  checkAllMarketsLoaded: function(){
    var me = this, isAll = true;
    if( !me.tryLoadSession && me.getOrdersDeferer){
      me.getOrdersDeferer.resolve([]);
      return true;
    }

    if (me.sessions.length <=0){
      isAll = false;
      return false;
    }
    /*me.sessions.forEach(function(session){
          Object.keys(session.markets).forEach(function (m) {
      if (!m.loaded){
        isAll = false;
        return false;
      }
    });
    });*/
    if (isAll && me.getOrdersDeferer){
      me.returnAllOrders();
    }
    return  isAll;
  },

  onOrderMassStatusRequest: function(msg, fix){
    var me = this,
        totNumReports, lastRptRequested,
        exDestination = msg[30],
        session = me.findSession(fix);//LastMkt
    //Market_Key key(sessionID, exDestination);
    console.log("onOrderMassStatusRequest");
    if(msg[911]) {//TotNumReports))
      totNumReports = msg[911];
      // market_entry.total_count = parseInt(totNumReports, 10);
      //market_entry.loaded_records = 1;

    } else if(msg[912]){//LastRptRequested
      lastRptRequested = msg[912];
      if (lastRptRequested == "Y") {
        // market_entry.loaded_records = market_entry.total_count;
        session.markets.loaded = true;
        me.checkAllMarketsLoaded();
        me.toLog(exDestination+' loaded ');
      }
      else {
        // ++market_entry.loaded_records;
      }
    } else {
      //++market_entry.loaded_records;

    }
    me.onExecutionReport(msg, fix);
    /*if(market_entry.total_count <= market_entry.loaded_records) {
     market_entry.loaded = true;
     Parent()->Router().RemoveRequest(market_entry.requestID, this, sessionID);
     }*/

  },

  onExecutionReport: function(msg, fix) {
    var me = this;
    var execType;
    var added = false;
    var updated = false;
    var deleted = false;
    var session = me.findSession(fix);//LastMkt
    var execType = 0;
    if (msg[150]) {//ExecType
      execType = msg[150];
      if (execType == 8) {//8 = Rejected
        me.onOrderRejected(msg, fix);
        return;
      }
    }

    var exDestination =  msg[30];//LastMkt
    var orderID = msg[37];//OrderID
    /* orderState
     0 = New
     1 = Partially filled
     2 = Filled
     3 = Done for day
     4 = Cancelled
     5 = Replaced
     6 = Pending Cancel
     7 = Stopped
     8 = Rejected
     9 = Suspended
     A = Pending New
     B = Calculated
     C = Expired
     D = Accepted for bidding
     E = Pending Replace*/
    var  orderState = 0;
    if (msg[39]) { //OrdStatus
      orderState = msg[39];
    }
    var session = me.findSession(fix);
      var order = _.find(session.markets.data, function(o) {
        return orderID == o[37];
      })
     if (order) {
      switch (orderState) {
        case 'A':
        case '6' :
        case 'E':
          return;
      }
      //order[39] =  msg[39]
      //order[60] =  msg[60];//transactTime
      Ext.apply(order, msg);
    } else {
      var msgByClOrdID = _.find(session.markets.data, function (d) {
        return d[11] == msg[11]
      });
      if (msgByClOrdID) {
        Ext.apply(msgByClOrdID, msg)
        msg = msgByClOrdID;
      } else {
        msg = me.mapsOrderFields(msg)
        session.markets.data.push(msg);
        added = true;
      }

    }
    console.log('fireEvent order');
    me.fireEvent('order', {msg: msg, added: added});
    if (added) {
      if (execType == 5) {//Replace
        var origClOrderId = msg[41];//OrigClOrdID
        if (origClOrderId) {
          console.log('replace');

        }

      }
    }

  },
  onTradeCaptureReportAck:function(mes, fix) {
    console.log('$$$AR', mes);
  },

  onTradeCaptureReport: function(mes, fix){
    var me = this,
        exDestination = mes[30];//LastMkt
    console.log("===============me.tradeReqId", me.tradeReqId,  mes[568]);
    var session = me.findSession(fix);//LastMkt
    if (session && me.tradeReqId === mes[568]) {
      //check that xist fill order
      var filled = session.markets.data.filter(function(order){return ['1','2'].includes(order[39])})
      var filled11 = filled.map(function(order){return order[11]})
      var isOwn = mes[552].some( function(side) {
        return side[11] && filled11.includes(side[11])
      })
      if (isOwn) {
        me.fireEvent('trade', {msg: mes, added: true});

        session.markets.trades.push(mes);
      }

    }
  },

  onReject:function(mes, fix){
    CONTROLLER.showNotification('Reject message', 'FIX Server ' + fix.sessionName, mes[58], 5000);
  },
//http://codebeautify.org/xmltojson
    //RDR::HRecord hRec = find_record(session_id, exDestination, orderID);
    /*
     if(hRec == NULL) {

     hRec = CreateRecord();

     hRec->Field(RDR::BUYSELL)->Update(get_buy_sell(msg).c_str());
     hRec->Field(FIX_EXT::EX_DESTINATION)->Update(exDestination.c_str());

     safe_update_record(hRec, msg, FIX::FIELD::OrderID);
     safe_update_record(hRec, msg, FIX::FIELD::Symbol);
     safe_update_record(hRec, msg, FIX::FIELD::SecurityID);
     safe_update_record(hRec, msg, FIX::FIELD::SecurityIDSource);
     safe_update_record(hRec, msg, FIX::FIELD::Side);

     std::string currency = safe_get_value(msg, FIX::FIELD::Currency);
     if(!currency.empty()) {
     safe_update_record(hRec, msg, FIX::FIELD::Currency);
     }
     else {
     std::string securityID = safe_get_value(msg, FIX::FIELD::SecurityID);
     std::string securityIDSource = safe_get_value(msg, FIX::FIELD::SecurityIDSource);

     RDR::HRecord symbol = Parent()->Router().Find(sessionID, exDestination.c_str(), securityID, securityIDSource);
     if(symbol != NULL) {
     String currency = symbol->Field(FIX::FIELD::Currency)->ToString();
     hRec->Field(FIX::FIELD::Currency)->Update(currency);
     }
     }
     hRec->Field("SESSION_ID")->Update(session_id.c_str());
     AddRecord(hRec);

     added = true;
     }
     else {
     switch(orderState) {
     case FIX::OrdStatus_PENDINGNEW:
     case FIX::OrdStatus_PENDING_CANCEL :
     case FIX::OrdStatus_PENDING_REPLACE:
     return;
     }
     }

     for(FIX::FieldMap::iterator s = msg.begin(); s != msg.end(); ++s) {
     int tag = s->first;
     // filled in the adding record
     if(tag == FIX::FIELD::OrderID ||
     tag == FIX::FIELD::Symbol ||
     tag == FIX::FIELD::SecurityID ||
     tag == FIX::FIELD::SecurityIDSource ||
     tag == FIX::FIELD::Side ||
     tag == FIX::FIELD::Currency ||
     tag == FIX::FIELD::LastMkt) {
     continue;
     }
     if(tag == FIX::FIELD::OrdStatus) {
     String rd_state = get_radar_order_state(msg);
     hRec->Field(RDR::TRANSACTION_STATE)->Update(rd_state);

     safe_update_record(hRec, msg, tag);
     }
     else if(tag == FIX::FIELD::TransactTime) {
     DT::Timestamp ts;
     std::string transactTime= safe_get_value(msg, FIX::FIELD::TransactTime);
     fix_to_radar_timestamp(ts, transactTime);
     hRec->Field("TRANSACT_TIME")->Update(ts);
     }
     else {
     safe_update_record(hRec, msg, tag);
     }
     updated = true;
     }
     if(added) {


     RDR::HTableMsg table_msg = new RDR::TableMsg(RDR::TableMsg::RECORDS_UPDATED, this);
     table_msg->AddRecordMsg(hRec, RDR::RecordMsg::ADDED);

     // lookup previous one
     if(execType == FIX::ExecType_REPLACE) {
     String origClOrderId = safe_get_value(msg, FIX::FIELD::OrigClOrdID).c_str();
     if(!origClOrderId.empty()) {
     HColumn column = Columns()->Find(FIX::FIELD::ClOrdID);
     if(column != 0) {
     HRecords records = this->Records();
     for(int r=records->Count(); --r >= 0;) {
     HRecord record = records->At(r);
     String clOrderId = record->Field(column)->ToString();
     if(clOrderId == origClOrderId) {
     record->Field(RDR::TRANSACTION_STATE)->Update(RDR::ORDER_INACTIVE);
     record->Field("TRANSACTION_STATE")->Update("5");
     //if(delete_record(record)) {
     //table_msg = new RDR::TableMsg(RDR::TableMsg::RECORDS_LOADED, this);
     table_msg->AddRecordMsg(record, RDR::RecordMsg::UPDATED);;
     //table_msg->AddRecordMsg(record, RDR::RecordMsg::UPDATED);
     //}
     break;

     }

     }
     }
     }

     }
     //std::string execType = msg.
     NotifyObservers(table_msg);

     }
     else if(updated) {

     RDR::HTableMsg table_msg = new RDR::TableMsg(RDR::TableMsg::RECORDS_UPDATED, this);
     table_msg->AddRecordMsg(hRec, RDR::RecordMsg::UPDATED);
     NotifyObservers(table_msg);

     }
     }
     */



  unsubscribe:function(fixWS) {
    var me = this;
    fixWS.un('msg_8', me.onMessage, me);
    fixWS.un('msg_9', me.onOrderRejected, me);
    fixWS.un('msg_AE', me.onTradeCaptureReport, me);
    fixWS.un('msg_AR', me.onTradeCaptureReportAck, me);
    fixWS.un('msg_3', me.onReject, me);

  }


})
