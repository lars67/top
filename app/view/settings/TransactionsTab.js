Ext.define('top.view.settings.TransactionsTab', {
  extend: 'Ext.panel.Panel',
  alias: 'widget.transactionstab',
  border: 0,
  requires: [
    'top.view.settings.SettingsHeader',
    'top.model.FixServerModel',
    'Ext.window.Toast',
    'top.model.lvCombo',
    'Ext.ux.colorpick.Field'

  ],
  layout:{
    type: 'fit',
  },
  tradeTypes: {
    1:'Regular Trade',
    2:'Block Trade',
    3:'EFP Trade',
    4:'Transfer Trade',
    5:'Late Trade',
    6:'T Trade',
    7:'WAP Trade',
    8:'Bunched Trade',
    9:'Late bunched Trade',
    10:'Prior Reference Price Tra',
    11:'OTC Trade',
    20:'Dividend',
    21:'Cashe flow',
    22:'Portfolio correction',
    23:'Underlying correction',
    24:'Contract correction',
    25:'Stock loan',
    26:'Close trade'
 },
  tradeStates: {
    1:  'Active trade',
    2:  'Deleted trade',
    4:  'Closed trade'
  },
  colorRenderer : function(v) {
    v = v || '';
    var lower = v.toLowerCase();
    return Ext.String.format('<span  class="top-colorpicker" style="background: #{0}"></span><span>{1}</span>', lower, v);
  },
  getObj: function(baseObj){
    var obj = {renderer: this.colorRenderer};
    Ext.apply(obj, baseObj);
    return obj;
  },
  toArray: function(obj, cat) {
    ar = [];
    for (name in obj) {
      ar.push({name:name, value: obj[name], category:cat})
    }
    return ar;
  },
  getSource: function(ar) {
    var source = {};
    ar.forEach(function(p){
      var nm = p.name || p.label;
      source[nm+'_color'] =  p.color || SETTINGS.fix.ordersDefault.color;
      source[nm+'_bkg'] = p.bkg || SETTINGS.fix.ordersDefault.bkg;
      source[nm+'_bold'] =  p.bold || SETTINGS.fix.ordersDefault.bold;
    });
    return this.toArray(source, 'ct');
  },
  getSourceData: function(ar) {
    var me = this,
       source = {};
    me.store.data.items.forEach(function(item){
      source[item.data.field || item.data.name] = item.data.value;
    })
    return source;
  },
  getTradeSettingsByKey: function(keySettings, categoryName, names) {
    return Object.keys(SETTINGS.transaction)
       .filter(function(key){ return key.indexOf(keySettings) === 0})
       .map(function(key){ return {name: names[key.slice(2)], value: SETTINGS.transaction[key], field: key, category:categoryName}});

  },

  getTransactionSource: function() {
    var me = this,
       source = {};
//    source.isToday = SETTINGS.transaction.isToday;
    source.from = SETTINGS.transaction.from || new Date();
//    source.till = SETTINGS.transaction.till;
    return this.toArray(source, 'Dates')
       .concat(me.getTradeSettingsByKey('ts', 'Transaction States', me.tradeStates))
       .concat(me.getTradeSettingsByKey('tt', 'Transaction Types', me.tradeTypes));
  },
  dateRenderer: function (d) {
    if(!d) {
      return null;
    }
    return typeof d === 'string' ? d.split('T').shift() : Ext.util.Format.date(d,'Y-m-d');
  },
  getSourceConfig: function() {
    var me = this,
      sourceConfig = {},
      orderTrades = SETTINGS.fix.orders.concat(SETTINGS.fix.trades);
    function appendLen(l, s) {
      for (var j =0; j<l; j++){
        s = '.'+s;
      }
      s[0]='-';
      return s;
    }
    orderTrades.forEach(function(p){
      var nm = p.name || p.label;
      sourceConfig[nm+'_color'] =  me.getObj({displayName: STRINGS.get(p.label)+' Color', editor: { xtype: 'colorfield', selectOnFocus: true }})
      sourceConfig[nm+'_bkg'] =  me.getObj({displayName: appendLen(p.label.length, ' Background'), editor: { xtype: 'colorfield', selectOnFocus: true }})
      sourceConfig[nm+'_bold'] =  {displayName: appendLen(p.label.length, ' Bold'), type:'boolean'}
    });

    /*sourceConfig.isToday = {
      displayName:STRINGS.get('isToday'),
      editor:  new Ext.grid.CellEditor({
        field: new Ext.form.field.ComboBox({
          editable: false,
          listeners: {
            select: function ( chk, newValue, oldValue, eOpts ){
              var grid = chk.up('grid');
              var rec = grid.store.findRecord('name', 'isToday');
              rec.data.value = newValue.data.field1;
              grid.store.filterBy(me.filterCommon, grid);
            }
          },
          store: [[ true, 'Yes'], [false,'No']]
        })
      }),
      type:'boolean'
    },*/
    sourceConfig.from = {displayName: STRINGS.get('dateFrom'), type:'date', renderer:me.dateRenderer}
    //sourceConfig.till = {displayName: STRINGS.get('dateTill'), type:'date', renderer:me.dateRenderer}
    return sourceConfig;
  },

  initComponent:function () {
    var me = this;
    me.tab = 'Orders';
    me.dbparamName = "transactions-" + user_login;
    me.store = Ext.create('Ext.data.Store', {
      fields: ['category'],
      groupField: 'category'
    });
    me.store.loadData(me.getSource(SETTINGS.fix.orders));

    me.items = [
      {
        title: STRINGS.get('orderColors'),
        layout:'fit',
        items: [{
          xtype: 'propertygrid',
          store: me.store,
          sortableColumns: false,
          nameColumnWidth: 180,
          sourceConfig: me.getSourceConfig(),
          layout: 'fit',
          features: [{ ftype: 'grouping', groupHeaderTpl: '{name}' }],
          listeners:{
            viewready: function() {
              var h = me.down('grid').down('.x-group-hd-container');
              me.hideGroupHeader();
            }
          },
          tbar: [
            {
              xtype: 'segmentedbutton',
              itemId: 'tabs',
              items:  [
                {
                  text:'Orders',
                  pressed:true
                },
                {
                  text:'Trades'
                },
                {
                  text:'Filter'
                }],
              listeners: {
                toggle: me.toggleTab
              }
            },
            {
              xtype:'tbfill'
            },
            {
              text:'Save',
              handler: me.saveOrderSettings
            },
            {
              text:'Load default',
              handler: me.loadDefault
            }
          ]
        }]
      }];
    this.callParent(arguments);
    this.down('grid').editors.date.field.format = 'Y-m-d';

  },

  saveOrderSettings: function(){
    var me = this,
       holder = me.up('grid').up('panel').up('panel'),
       source =  holder.getSourceData(),
       tabs = holder.down('toolbar').getComponent('tabs'),
       pressed = tabs.down('[pressed=true]'),
       nm = holder.getAction(pressed.text);
    if (nm === 'orders' || nm === 'trades') {
      SETTINGS.fix[nm].forEach(function(p){
        var nm = p.name || p.label;
        p.color = source[nm+'_color'];
        p.bkg = source[nm+'_bkg'];
        p.bold = source[nm+'_bold'];

      });
      SETTINGS.prepareCSS({fix:true});
    } else {
      Object.keys(SETTINGS.transaction).forEach(function(key){
        SETTINGS.transaction[key] = source[key];
      });
    }

    WINDOWSMNG.fireEvent('transactionSettingsChanged', SETTINGS.transaction);
    top.service.Settings.changed = true;



  },
  getAction: function (txt) {
    switch (txt) {
      case 'Orders':
        return 'orders';
      case 'Trades':
        return 'trades';
      default:
        return '?'
    }
  },
  loadDefault: function() {
    var me = this, source = me.up('grid'), holder = source.up('panel').up('panel'),
        tabs = holder.down('toolbar').getComponent('tabs'),
        pressed = tabs.down('[pressed=true]'),
        nm = holder.getAction(pressed.text);
    if (['orders', 'trades'].includes(nm)) {
      SETTINGS.fix[nm] = [];
      SETTINGS.userSettings.fix[nm].forEach(function(s){
        delete s.id
        var sNew = {};
        Ext.apply(sNew, s);
        SETTINGS.fix[nm].push(s);
      });
      source.store.loadData(holder.getSource(SETTINGS.fix[nm]));
      SETTINGS.prepareCSS({fix:true});
    } else {
      SETTINGS.transaction = {};
      Object.keys(SETTINGS.userSettings.transaction).forEach(function(key){
        delete key.id
        SETTINGS.transaction[key] = SETTINGS.userSettings.transaction[key];
      });

      source.store.loadData(holder.getTransactionSource.call(holder));

    }
    top.service.Settings.changed = true;7
  },

  filterCommon : function(record) {
    var propertyName = record.data.name;
    var recIsToday = record.store.findRecord('name', 'isToday');
    return !(recIsToday.data.value && ['from', 'till'].indexOf(propertyName) >=0);
  },
  hideGroupHeader: function() {
     var els = this.getEl().query('.x-group-hd-container');
     var header = Ext.fly(els[0]);
     header.setStyle('display', 'none');
  },
  toggleTab: function(segbtn, btn, pressed) {
   var me = this, grid =  me.up('grid'), holder = grid.up('panel').up('panel');
   if (pressed) {
     me.tab = btn.text;
     if (btn.text === 'Orders') {
       grid.store.clearFilter();
       grid.store.loadData(holder.getSource(SETTINGS.fix.orders));
       holder.hideGroupHeader.call(holder);
     } else if (btn.text === 'Trades') {
       grid.store.clearFilter();
       grid.store.loadData(holder.getSource(SETTINGS.fix.trades));
       holder.hideGroupHeader.call(holder);
     } else {
       grid.store.loadData(holder.getTransactionSource.call(holder));
       //grid.store.filterBy(holder.filterCommon, grid);
     }
   }

  }


});
