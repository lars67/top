Ext.define('top.view.transactions.transactionsController', {
  extend: 'Ext.app.ViewController',
  alias: 'controller.transactions',
  requires: [],

  mixins: {
    tabhelper : 'top.mixins.TabHelper'
  },
  tabsName:'transtabs',
  renameTabToSymbol: false,
  mapOrderFields : {
      55:"Symbol",
      37:"NO",
      39:"State",
      54:"Side",
      40:"Type",
      38:"Qty",
      44:"Price",
      56:"Client",
      30:"Market",
      14:"Filled",
      60:"TransactTime"
  },
  mapTradeFields : {
    55:"Symbol",
    571:"NO",
    828:"State",
    54:"Side",
    150:"Type",
    32:"Qty",
    31:"Price",
    56:"Client",
    30:"Market",
    60:"TransactTime"
  },
  fields: [
    {name:"Symbol", dataIndex: "Symbol", def:true},
    {name:"NO", dataIndex:"NO", def:true},
    {name:"TransactTime", dataIndex:"TransactTime", def:true},
    {name:"State", dataIndex:"State", def:true, lookup:true},
    {name:"Side", dataIndex:"Side", def:true, lookup:true},
    {name:"Type", dataIndex:"Type", def:true, lookup:true},
    {name:"Qty", dataIndex:"Qty", def:true},
    {name:"Price", dataIndex:"Price", def:true},
    {name:"Filled", dataIndex:"Filled"},
    {name:"Client", dataIndex:"Client", def:true},
    {name:"Market", dataIndex:"Market"}
  ],



  init: function () {
    var me = this,
        dt = new Date();
    SETTINGS.prepareCSS();
    me.mixins.tabhelper.init(me);
    me.ordersData = CONTROLLER.fix.orders;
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
              ///Ext.apply(msg, me.contextRecordData);
              //top.service.FixWSClient.sanitarize(msg);
            Ext.apply(msg, {
              11: me.nord + "_" + (1 + dt.getMonth()) + "_" + dt.getDate(),
              35: 'F',
              //37: me.contextRecordData[37],
              60: top.service.FixWSClient.getUTCTimeStamp(),
              100: me.contextRecordData[30]
            });

            WINDOWSMNG.getFixWSClient().then(
                  function (fixWS) {
                    console.log('$$$ delete order %j',msg);
                    fixWS.send(msg);
                  },
                  function (err) {
                    CONTROLLER.showNotification(err, 'FIX Server '+fixWS.sessionName, 'Error in connection establishment', 5000)
                  }
              )
          }

        }),
        Ext.create('Ext.Action', {
          iconCls: 'icon-dividend',
          text: 'Change',
          handler: function (widget, event) {
            WINDOWSMNG.createWindow('top.view.order.orderWin',
                {order:me.contextRecordData});
          }
        })
      ]
    })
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
          tabs : me.view.tabs ,
          columns:cols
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
          var isTrade = record.data.hasOwnProperty(828),
              val = _.find(values[(isTrade ? 'T_' : '' )+ metaData.column.dataIndex].value, function(v){ return v._enum == value})
          return val ? val._description : value;
        }
      }
      if (me.fields[j].dataIndex == 'TransactTime'){
        col.renderer = function(val, meta, rec) {
          var y, m, d, time;
          val.split('.');
          val = typeof val === 'string' ? val : val[0];
          y = val.substr(0, 4);
          m = val.substr(4, 2);
          d = val.substr(6, 2);
          time = val.substr(val[8] == '-' ? 9 : 8);
          return Ext.String.format('{0}-{1}-{2} {3}', y, m, d, time);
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
    var modelName = 'transactionsModel' + Math.round(100000 * Math.random());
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
      this.storeTab()
    }

  },

  prepareTabs: function(){
    var me = this, rtabs = [],
        tabs = ['Orders', 'Trades', 'All'];
    Ext.each(tabs, function(t, i){
      var o = me.getTabItemObject({text: t});
      if(i==0) {
        o.pressed = true;
      }
      rtabs.push(o);
    });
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

  onOrderTradeData : function(data){//TODO move to correct place
    var me = this;
    me.view.setLoading(false);
    console.log('onOrderTradeData %j', data)
    if (data.clear){
      me.view.store.loadData([]);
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
          }
        }
      }
    }
  },

  setTab:function(tab) {
    var me = this;
    //tab - can be number - index in the me.tabs or
    /* if (typeof tab == 'string') {
     tab = _.findIndex(me.tabs, {name: tab});
     }
     me.storeTab();*/
      var addOrders = tab == 'All' || tab == 0 || tab == 'Orders',
          addTrades = tab == 'All' || tab == 1 || tab == 'Trades';
      me.ordersData.getOrderTrades(addOrders, addTrades).then (
          function(orders){
            orders.map(function(o){
              me.mapFields(o);
            })
            me.view.store.loadData(orders);
            me.view.setLoading(false);
/*            if (!me.subscribedOnOrderData) {
              me.ordersData.on('order', me.onOrderTradeData, me);
              me.subscribedOnOrderData = true;
            }*/
          }
      );
    if (!me.subscribedOnOrderData) {
      me.ordersData.on('order', me.onOrderTradeData, me);
      me.subscribedOnOrderData = true;
    }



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
    if (me.subscribedOnOrderData){
      me.ordersData.un('order', me.onOrderData, me);
    }

    // if (view.up('window') && view.up('window').dd) {
    //  view.up('window').dd.removeListener('dragend', me.onWinDragEnd, me);
    //}
    //me.marketDataService.unsubscribe(me.onSubscribeBinded);
  },



  requestData: function (record) {
    var me = this;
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
    me.marketDataService.send(record)
  },

  lookupSymbolHandler:function (combo, record, eOpts) {
    if (record.data){
      record.data.Symbol = record.data.symbol;
      this.requestData(record.data);
      combo.reset();
    }
  },
  beforequeryLookupSymbol:function(plan){
    plan.query = 'select * from html where url ="https://s.yimg.com/aq/autoc?query='+plan.query+'&callback=c&region=us&lang=en-US&page=1&start=0&limit=25"';
    console.log('plan.query '+plan.query);

  },
  marketgridRowChange: function (rowObj, id) {
    var me = this;
    if (!me.view.up('window') || !me.view.up('window').isVisible()) {
      return;
    }
    if (me.currentTab.dynamic){
      me.requestData(rowObj.record);
    }
    me.masterRecord = rowObj.record;
  },

  setTitle:function(){
    var me = this,
        w = me.view.up('window');
    if (w) {
      w.setTitle('Depth ' + ( me.record ? me.record.Symbol: ''));
    }
  },

  setDynamic:function(value, symbol){
    var me = this;
    me.currentTab.dynamic = value;
    if (value){
      if (me.masterRecord) {
        me.requestData(me.masterRecord);
      }
    }
  },

  test1:function(){
  /*  var msg = '8=FIX.4.49=29935=AE34=549=Fats Fast Market52=20160713-16:09:01.38556=CRIMEA17=86276295822=430=XVIE31=1032=1048=AT000073000755=ANDR60=20160713-05:52:4275=20160713150=F552=254=237=0381=0453=1448=CRIMEA54=137=862749536381=0453=1448=CRIMEA528=A568=ad_XVIE_2570=N571=899741354828=0912=Y10=004';
    WINDOWSMNG.getFixWSClient().then(
        function (fixWS) {
        //  var par = msg.split( String.fromCharCode(1) );
          fixWS.parse(msg);
        });*/



  }
})
