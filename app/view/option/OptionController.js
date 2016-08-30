Ext.define('top.view.option.OptionController', {
  extend: 'Ext.app.ViewController',
  alias: 'controller.option',
  requires : [
    //'top.view.option.BS'
  ],
  mixins: {
    tabhelper : 'top.mixins.TabHelper'
  },
  tabsName: 'optiontabs',
  renameTabToSymbol: true,

  getSnapshot:function () {
    var me = this,
     //   cols = [],
        view = this.getView();
   // for (var j = 0; j < view.columns.length; j++) {
    //  cols.push({hidden:view.columns[j].hidden});
   // }
    return this.view.getSnapshot(
        {
          tabs : me.view.tabs ,
          //columns:cols
          // dynamic: me.dynamic,
          //   columns: cols,
          //  masterRowObj: me.masterRowObj
        });
  },
  init: function() {
    var me = this;
    me.mixins.tabhelper.init(me);
    me.ds = Ext.create('top.view.option.DS', {processCallback: function(changes){
      console.log("----->%j", changes);
      if (me.requestedData) {
        me.view.setLoading(false);
        me.view.store.loadData(changes);
        me.requestedData = false;
        me.lookupReference('expirations').store.loadData(me.ds.expirationDates);
        me.lookupReference('expirations').setValue(me.ds.expirationDate);
      }
    }});


    /* Ext.data.JsonP.request({

     url : 'https://query2.finance.yahoo.com/v7/finance/options/' + 'MSFT',
     params : {
     formatted:true,
     lang:'en-US',
     region:'US',
     date:'1472774400',
     straddle:true
     //&corsDomain=finance.yahoo.com
     },
     timeout:30000,
     success: function(result) {
     console.log("ok");
     //   callback(result);
     },
     failure: function(){
     console.log("not ok");
     // callback(null);
     }

     });*/


  },
  prepareGrid:function(){
    var me = this, view = me.view,
    model = me.getViewModel(),
    columns = [];

    function isHidden(nm, ind) {
      if (me.view.columns) {
        if (_.isObject(me.view.columns[0])) {
          return ind < me.view.columns.length  ? me.view.columns[ind].hidden : true;
        } else {
          return  me.view.columns.indexOf(nm) < 0
        }
      } else {
        return  model.visibleColumns.indexOf(nm) < 0;
      }
    }

    function getFields(flds) {
      var flds = model.fields.map(function(f){
        return f.name || f.dataIndex;
      });
      return flds;
    }


    for (var j = 0; j < model.fields.length; j++) {
      var t = "string";
      var col = {
        text: model.fields[j].name,
        dataIndex: model.fields[j].dataIndex,
        hidden: isHidden(model.fields[j].dataIndex, j),
        type: t,
        align :'right',
        width: 75
      }
      //if (Ext.isObject(me.defaultColumnsProp[me.fields[j]]))
      //  Ext.apply(col, me.defaultColumnsProp[me.fields[j]]);
      //if (view.config.columns)
      //  Ext.apply(col, view.config.columns[j])
      //if (t == 'float' || t == 'int')
      //  col.align = 'right';
      //if(t == 'float') {
        col.renderer = function (value, metaData, record, row, col, store, gridView) {
          return value ? value : '';
        }
      //}
      columns.push(col);
    }
    view.columns = top.tools.Util.setGridColumnsOrder(view.columns, columns);
    var modelName= 'optionModel' + Math.round(100000*Math.random());
    Ext.define(modelName, {
      extend:'Ext.data.Model', fields:getFields()
    });

    view.store = {
      model: modelName,
      data: [],
    };
  },

  lookupSymbolHandler:function (combo, record, eOpts) {
    var me = this;
    if (record.data){
      record.data.Symbol = record.data.symbol;
      me.record = me.view.record = record;
      me.requestData(record.data);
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

  setDynamic:function(value, symbol){
    var me = this;
    me.currentTab.dynamic = value;

    if (value){
      if (me.masterRecord) {
        me.requestData(me.masterRecord);
      }
    }
  },

  setTitle:function(){
    var me = this,
        w = me.view.up('window');
    if (w) {
      w.setTitle('Depth ' + ( me.record ? me.record.Symbol: ''));
    }
  },

  toggleOptionTab: function(container, button, pressed) {

    //console.log("User toggled the '" + button.text + "' button: " + (pressed ? 'on' : 'off'));
    if (pressed) {
      this.currentBtnTab = button;
      this.setTab(button.getText());
    } else {
      this.storeTab()
    }

  },

  setTab:function(tab) {
    var me = this;
    //tab - can be number - index in the me.tabs or
    if (typeof tab == 'string') {
      tab = _.findIndex(me.tabs, {name: tab});
    }

    me.storeTab();

    me.currentTab = me.tabs[tab];
    if (me.currentTab.record) {
      me.record = me.view.record = me.currentTab.record;
      me.view.symbol = me.currentTab.record.Symbol;
      me.requestData(me.view.record);
    } else if (me.currentTab.symbol){
      me.requestData(me.currentTab.symbol, me.currentTab.date);
    } else {
      me.record = me.view.record = me.currentTab.record;
      me.view.symbol = '';
      me.view.store.loadData([]);
      me.view.setLoading(false);
    }
    me.lookupReference('btnDynamic').setPressed(!!me.currentTab.dynamic);
  },

  storeTab: function(){
    var me = this;
    if (me.currentTab) {
      if (me.record){
        me.currentTab.record =  me.record;
        me.currentTab.symbol =  me.record.Symbol;

      }
      me.ds.stop();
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

  onCloseWin: function () {
    var me = this, view = me.getView();
    me.isStopped = true;
    me.ds.stop();
   // if (this.view.isWindowed) {
   //   WINDOWSMNG.un('marketgrid_row_change', me.marketgridRowChange, me);
   // }
   // if (view.up('window') && view.up('window').dd) {
   //   view.up('window').dd.removeListener('dragend', me.onWinDragEnd, me);
   // }
   // me.marketDataService.unsubscribe(me.onSubscribeBinded);
  },

  requestData: function (record, date) {
    var me = this;
    if (typeof record  == 'string') {
      me.view.symbol = record;
    } else {
      me.record = record;
      me.view.symbol = record.Symbol;
    }
    var tab = _.find(me.tabs, {name: me.currentTab.name});
    if (!me.currentBtnTab){
      me.currentBtnTab =  me.findTab(tab.name)
    }
    tab.name = me.checkNewName(me.view.symbol);
    tab.symbol = me.view.symbol;
    if (date) {
      tab.date = date;
    }
    me.currentBtnTab.setText(tab.name);

    me.view.setLoading(true);
    me.requestedData = true;
    me.setTitle();
    me.ds.getData(tab.symbol, tab.date);

  },

  selectExpiration:function(combo, record, eOpts) {
    var me = this;
    me.requestData(me.currentTab.symbol, record.data.value);
  }

});