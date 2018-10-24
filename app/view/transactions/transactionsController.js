var TRADES = 'Trades';

Ext.define('top.view.transactions.transactionsController', {
  extend: 'Ext.app.ViewController',
  alias: 'controller.transactions',
  requires: [],
  mixins: {
    tabhelper : 'top.mixins.TabHelper'
  },
  requires: ['top.service.PSObserver'],
  tabsName: 'transtabs',
  renameTabToSymbol: false,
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
  mapTradeFields : {
    55: "Symbol",
    571: "NO",
    828: "State",
    54: "Side",
    150: "Type",
    32: "Qty",
    31: "Price",
    56: "Client",
    30: "Market",
    60: "TransactTime"
  },
  mapPSTradeFields : {
    underlying: "Symbol",
    trade_id: "NO",
    state: "State",
    side: "Side",
    type: "Type",
    volume: "Qty",
    price: "Price",
    user: "Client",
    30: "Market",
    trade_time: "TransactTime"
  },

  fields: [
    {name: "Symbol", dataIndex: "Symbol", def: true},
    {name: "NO", dataIndex: "NO", def:true},
    {name: "TransactTime", dataIndex: "TransactTime", def: true},
    {name: "State", dataIndex: "State", def: true, lookup: true},
    {name: "Side", dataIndex: "Side", def: true, lookup: true},
    {name: "Type", dataIndex: "Type", def: true, lookup: true},
    {name: "Qty", dataIndex: "Qty", def: true},
    {name: "Price", dataIndex: "Price", def: true},
    {name: "Filled", dataIndex: "Filled"},
    {name: "Client", dataIndex: "Client", def: true},
    {name: "Market", dataIndex: "Market"}
  ],

  tradePSType:{
    '1': 'Regular Trade',
    '2': 'Block Trade',
    '3': 'EFP Trade',
    '4': 'Transfer Trade',
    '5': 'Late Trade',
    '6': 'T Trade',
    '7': 'WAP Trade',
    '8': 'Bunched Trade',
    '9': 'Late bunched Trade',
   '10': 'Prior Reference Price',
   '11': 'OTC Trade',
   '20': 'Dividend',
   '21': 'Cashe flow',
   '22': 'Portfolio correction',
   '23': 'Underlying correction',
   '24': 'Contract correction',
   '25': 'Stock loan',
   '26': 'Close trade'},

  tradePSState: {
    '1':  'Active trade',
   '2':  'Deleted trade',
    '4':  'Closed trade'
  },
  tradePSSide: {
   'S':'SELL',
    'B':'BUY'
  },

  init: function () {
    var me = this,
        dt = new Date();
    SETTINGS.prepareCSS();
    me.mixins.tabhelper.init(me);
    me.ordersData = CONTROLLER.fix.orders;
    me.psTrades = Ext.create('top.service.PSObserver');
    me.psTrades.add(TRADES, {params:me.getSettings()}, me.onPSTrades.bind(me), 10000);
    WINDOWSMNG.on('transactionSettingsChanged', me.transactionSettingsChangedHolder, me);
    WINDOWSMNG.on('portfolios_row_change', me.portfoliosRow_Change, me);

    me.contextMenu = Ext.create('Ext.menu.Menu', {
      items: [
        Ext.create('Ext.Action', {
          iconCls: 'icon_delete',
          text: 'Delete',
          handler: function (widget, event) {

            me.nord = localStorage[WINDOWSMNG.wsname + 'nord'] || 0;
            me.nord++;
            localStorage[WINDOWSMNG.wsname + 'nord'] = me.nord;
            var msg = {
                  15: me.contextRecordData[15],
                  22: me.contextRecordData[22],
                  38: me.contextRecordData[38],
                  // 40: me.contextRecordData[40],
                  41: me.contextRecordData[11],
                  //44: me.contextRecordData[44],
                  48: me.contextRecordData[48],
                  54: me.contextRecordData[54],
                  55: me.contextRecordData[55],
                }
                ;
            Ext.apply(msg, {
              11: me.nord + "_" + (1 + dt.getMonth()) + "_" + dt.getDate(),
              35: 'F',
              //37: me.contextRecordData[37],
              60: top.service.FixWSClient.getUTCTimeStamp(),
              100: me.contextRecordData[30]
            });
            CONTROLLER.fix.getSecurity( me.contextRecordData[55], me.contextRecordData[30]).then(
                function (secs) {
                  if (secs && secs.length > 0) {
                    try {
                      var fix = CONTROLLER.fix.getSession(secs[0].server);
                      fix.send(msg);
                    } catch(e) {
                      CONTROLLER.showNotification(err, Ext.String.format('FIX Server {0}', fixWS.sessionName),
                          'Error ', 5000);
                    }
                  } else {
                    CONTROLLER.showNotification('', 'FIX Server', 'Can\'t find FIX server', 5000);
                  }
                },
                function (err) {
                  CONTROLLER.showNotification(err, Ext.String.format('FIX Server {0}', fixWS.sessionName),
                      'Error in connection establishment', 5000);
                }
            )
          }

        }),
        Ext.create('Ext.Action', {
          iconCls: 'icon-dividend',
          text: 'Change',
          handler: function (widget, event) {
            WINDOWSMNG.recreateOneWindow('top.view.order.orderWin',
                {order:me.contextRecordData});
          }
        })
      ]
    })
    me.lookupReference('btnDynamic').setPressed(Boolean(me.view.isDynamic));
    me.lookupReference('settingsButton').setText(STRINGS.get('settings'));

  },
  getDateText: function(d) {
    if (typeof d === 'string'){
      return d.split('T').shift();
    } else {
      return Ext.Date.format(d, 'Y-m-d');
    }
  },
  getSettings: function() {
      var me = this;
      var isToday = SETTINGS.transaction.isToday,
         from = SETTINGS.transaction.from,
         till = SETTINGS.transaction.till,
         d = new Date(),
         params = {},
         from, till;

      if(isToday) {
        from = Ext.Date.format(d, 'Y-m-d');
        params.from =  me.getDateText(from);
      } else if (from) {
        params.from = me.getDateText(from);
      }
      if (till) {
        params.till =  me.getDateText(till);
      }
      me.titleText = isToday ? 'Today' : 'From '+from+ (till ? '  Till '+till : '');
      console.log('PARAMS=', params);
      return params;
  },

  transactionSettingsChangedHolder: function(transactionCommonSettings){
    console.log('transactionCommonSettings>>>>>>', transactionCommonSettings);
    var all = {};
    Ext.apply(all, {params:this.getSettings()}, this.filter);
    this.psTrades.update(TRADES, all);
  },

  rowDblClick:function(view, record , tr , rowIndex , e , eOpts ){
    WINDOWSMNG.createWindow('top.view.order.orderWin',
        {order:record.data});
  },

  itemContextMenu: function(view,record,item,index, e){
    e.stopEvent();
    this.contextRecordData = record.data;
    // WINDOWSMNG.createWindow('top.view.order.orderWin',
    //     {order:me.contextRecordData});
    this.contextMenu.showAt(e.getXY());
  },

  getSnapshot:function () {
    var me = this,
        view = this.getView(),
        cols = top.tools.Util.prepareGridColumns(view.columns);
    return this.view.getSnapshot(
        {
         columns:cols,
         isDynamic: me.view.isDynamic
        });
  },

  prepareGrid: function() {
    var me = this, view = me.view;
    function fillEntites(tag){
      return _.find(fix.fields.field, function(f){ return f._number == tag})
    }
    var fix = CONTROLLER.serverFiles.fix,
        values = {
          "State": fillEntites(39),
          "Side": fillEntites(54),
          "Type": fillEntites(40),
          "T_Type": fillEntites(150),
          "T_Side": fillEntites(54),
          "T_State": fillEntites(39)
        };


    var defColumns = [];
    for (var j = 0; j < me.fields.length; j++) {

      var t = me.fields.type || "string",
          col = {
            text: me.fields[j].name,
            dataIndex: me.fields[j].dataIndex,
            hidden: !me.fields[j].def,
            type: t
          };

      if (t == 'float' || t == 'int')
        col.align = 'right';
      if (t == 'float') {
        col.renderer = function (value, metaData, record, row, col, store, gridView) {
          return value == 0 ? '' : parseFloat(value).toFixed(2);
        }
      }
      if (me.fields[j].lookup){
        col.renderer = function (value, metaData, record, row, col, store, gridView) {
          var isTradeFix = record.data.hasOwnProperty(828),
              isTradePS = record.data.trade_id,
              ps =  me['tradePS'+metaData.column.dataIndex],
              list = isTradePS ?  Object.keys(ps) :
                     values[(isTradeFix ? 'T_' : '' )+ metaData.column.dataIndex].value;
              val = _.find(list, function(v){ return isTradePS ? v === value : v._enum == value})
          return val ? (isTradePS ? ps[val] :  val._description) : value;
        }
      }
      if (me.fields[j].dataIndex == 'TransactTime'){
        col.renderer = function(val, meta, rec) {
          var y, m, d, time;
          val = val.split('.');
          val = typeof val === 'string' ? val : val[0];
          if(rec.data.trade_id) {
            return val.replace('T',' ');
          } else {
            y = val.substr(0, 4);
            m = val.substr(4, 2);
            d = val.substr(6, 2);
            time = val.substr(val[8] == '-' ? 9 : 8);
            return Ext.String.format('{0}-{1}-{2} {3}', y, m, d, time);
          }
        }
      } else if (me.fields[j].dataIndex == 'Filled'){
        col.width = 110;
        col.minWidth = 110;
        col.renderer = function (val, meta, rec) {
          if (rec.data[38]){
            var v = (rec.data[38] > 0 ?  Math.round(100*(rec.data[14] / rec.data[38])) : 1);
            if (v <= 0) v=1;
            return Ext.String.format('<div class="rl_grid_progressbar"><div style="width: {0}%;"></div></div>', v);
          } else {
            return '';
          }
        };
      }
      defColumns.push(col);
    }
    view.columns = top.tools.Util.setGridColumnsOrder(view.config.columns, defColumns);
    var modelName = 'transactionsModel' + Ext.id();
    Ext.define(modelName, {
      extend: 'Ext.data.Model', fields: getFields(me.fields)
    });

    view.store = {
      model: modelName,
      data: [],
    };

    ///loadorders
    function getFields(flds) {
      var fields = [];
      for (var j = 0; j < flds.length; j++) {
        var f = {name: flds[j].name, type: flds[j].type || 'string'};
        fields.push(f);
      }
      return fields;
    }

  },

  toggleTransactionsTab: function(container, button, pressed) {
    //console.log("User toggled the '" + button.text + "' button: " + (pressed ? 'on' : 'off'));
    if (pressed) {
      this.currentBtnTab = button;
      this.setTab(button.getText());
    } else {
     // this.storeTab()
    }

  },

  prepareTabs: function(){
    var me = this, rtabs = [],
        tabs = ['Orders', 'Trades'];
    Ext.each(tabs, function(t, i){
      var o = me.getTabItemObject({text: t});
      if(i==0) {
        o.pressed = true;
      }
      rtabs.push(o);
    });
    rtabs.push();
    return  rtabs;
  },

  mapFields : function(msg) {
    var me = this,
        isTrade = msg.hasOwnProperty(828),
        maps =  isTrade ? me.mapTradeFields  :  me.mapOrderFields
    for (mapTag in maps){
      msg[maps[mapTag]] = msg[mapTag];
    }
    if (isTrade){
      msg[552].forEach(function(side) {
        if(side[37] != "0") {
          msg.Side = side[54];
          return true;
        }
      })
    }
    return msg;
  },

  canUse : function(msg){
    var isTrade = msg.hasOwnProperty(828),
        isNowTrade = this.currentBtnTab && this.currentBtnTab.getText() == 'Trade',
        isAll = this.currentBtnTab && this.currentBtnTab.getText() == 'All';
    return  isAll || (isTrade && isNowTrade) || (!isTrade && !isNowTrade);

  },

  onFixOrderTradeData : function(data){//TODO move to correct place
    var me = this;
    me.view.setLoading(false);
    console.log('onFixOrderTradeData %j', data)
    if (data.clear){
      var allFixs = me.view.store.getData().items.filter(function (d){return ! d.data.trade_id})
      me.view.store.remove(allFixs);
    } else {
      if (me.canUse(data.msg)) {
        if(data.added) {
          me.view.store.add(me.mapFields(data.msg));
        } else {
          var stag = data.tag || 11;
          rec = me.view.store.findRecord (stag, data.msg[stag]);
          if(rec){
            console.log('finded record')
            rec.set(me.mapFields(data.msg));
            rec.commit();
            me.view.getView().refreshNode(rec);
          } else {
            console.log('???????????????? notfinded record')
            me.view.store.add(me.mapFields(data.msg));
          }
        }
      }
    }
  },

  onPSTrades : function(data){
    var me = this;
    if(me.isOrdersTab) return;
    console.log('onPSTrades %j', data)

    if (!Array.isArray(data) || (Array.isArray(data) && data.length === 0)) {
      var allPS = me.view.store.getData().items.filter(function (d){return  d.data.trade_id})
      me.view.store.remove(allPS);
      return;
    }
    var dataMaps = data.map(function(row) {
      var rec = {};
      for (fld in me.mapPSTradeFields){
        var trgFld = me.mapPSTradeFields[fld];
        var val = row[fld];
        if (Array.isArray(trgFld)) {
          val = me[trgFld[1]][val];
          trgFld = trgFld[0]
        }
        rec[trgFld] = val;
      }
      rec.trade_id = row.trade_id;
      return rec;
    })
    console.log('onPSTrades dataMaps %j', dataMaps)
    dataMaps.forEach(function(rec) {
      trg = me.view.store.findRecord ('trade_id', rec.trade_id);
      if(trg){
        console.log('finded record')
        trg.set(rec);
        trg.commit();
        me.view.getView().refreshNode(trg);
      } else {
        console.log('add record')
        me.view.store.add(rec);
      }
    })
  },
  setTab:function(tab) {
    var me = this;
    if(tab === '?') {
    } else {
      me.isOrdersTab = tab == 0 || tab == 'Orders';
      me.fillTab();
    }
  },

  fillTab:function() {
    var me = this;
    me.setTitle();
    me.view.store.loadData([]);
    me.ordersData.getOrderTrades(me.isOrdersTab, !me.isOrdersTab).then (
       function(orders){
         orders.map(function(o){
           me.mapFields(o);
         })
         me.addFixData(orders);
    })
    if (!me.subscribedOnOrderData) {
      me.ordersData.on('order', me.onFixOrderTradeData, me);
      me.subscribedOnOrderData = true;
    }
    if (me.isOrdersTab) {
      me.psTrades.pause(TRADES);
    } else {
      var params = {};
      Ext.apply(params, {params:me.getSettings()}, me.filter);
      me.psTrades.update(TRADES, params);
    }

  },
  addFixData:function(orders) {
    var me = this;
    me.view.setLoading(false);
    orders.forEach(function(o){
      me.onFixOrderTradeData({msg:o});
    })
  },

  storeTab: function(){
    var me = this;
    if (me.currentTab) {
      if (me.record){
        me.currentTab.record =  me.record;
        me.currentTab.symbol =  me.record.Symbol;
      }
      if (me.lookupReference('btnDynamic')) {
        me.currentTab.dynamic =  me.lookupReference('btnDynamic').pressed;
      }
    }
  },

  clear:function() {
    // this.storeTab();
    this.record = null;
    this.cleared = true;
  },

  renderHandler: function () {
    var me = this;
    me.setTab(0);


  },

  onCloseFunc: function () {
    var me = this, view = me.getView();
    me.isStopped = true;
    me.psTrades.remove('Trades');
    WINDOWSMNG.un('transactionSettingsChanged', me.transactionSettingsChangedHolder, me);
    WINDOWSMNG.un('portfolios_row_change', me.portfoliosRow_Change, me);

    if (me.subscribedOnOrderData){
      me.ordersData.un('order', me.onOrderData, me);
    }
  },

  settingsButton : function(widget, event) {
    WINDOWSMNG.createOneWindow('top.view.settings.Settings', {tab:'transactions'})

  },


  requestData: function (record) {
    console.log(record);
    /*var me = this;
    me.record = record;
    me.view.symbol = record.Symbol;
    var tab = _.find(me.tabs, {name: me.currentTab.name});
    if (!me.currentBtnTab){
      me.currentBtnTab =  me.findTab(tab.name)
    }
    tab.name = me.checkNewName(me.view.symbol);
    tab.symbol = me.view.symbol;
    me.currentBtnTab.setText(tab.name);

    me.view.setLoading(true);
    me.setTitle();
    me.marketDataService.send(record)*/
  },
  /*
  lookupSymbolHandler:function (combo, record, eOpts) {
    if (record.data){
      record.data.Symbol = record.data.symbol;
      this.requestData(record.data);
      combo.reset();
    }
  },
  beforequeryLookupSymbol:function(plan){
   // plan.query = 'select * from html where url ="https://s.yimg.com/aq/autoc?query='+plan.query+'&callback=c&region=us&lang=en-US&page=1&start=0&limit=25"';
   // console.log('plan.query ' + plan.query);

  },
 */
  createFilter: function() {
    var me = this;
    me.filter = {};
    if (me.view.isDynamic && me.masterRecord) {
      me.filter = {filter: {portfolio: me.masterRecord.name}};
    }
  },
  clearFilter: function() {
    var me = this;
    me.filter = {};
  },
  portfoliosRow_Change: function (rowObj) {
    var me = this;
    if (!me.view.up('window') || !me.view.up('window').isVisible()) {
      return;
    }
    me.masterRecord = rowObj.record;
    if (me.view.isDynamic) {
      console.log('FillTab row change', me.masterRecord);
      me.createFilter();
      me.fillTab();
    }
  },


  setTitle:function(){
    var me = this,
        w = me.view.up('window'),
       title ='Transactions ';
    if (w) {
      if (!me.filter) {

      } else if(Object.keys(me.filter).length) {
        title+='for portfolio: ' +  me.masterRecord.name;
      } else {
        title+=me.titleText;
      }
      w.setTitle(title);
    }
  },

  setDynamic:function(value, symbol) {
    var me = this;
    me.view.isDynamic = value;
    if (value){
      if (me.masterRecord) {
        console.log('FillTab setDynamic', me.masterRecord);
        me.createFilter();
      }
    } else {
      me.clearFilter();
    }
    me.fillTab();

  },

})
