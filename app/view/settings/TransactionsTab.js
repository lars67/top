Ext.define('top.view.settings.TransactionsTab', {
  extend: 'Ext.panel.Panel',
  alias: 'widget.transactionstab',
  bodyPadding: 5,
  border: 0,
  requires: [
    'top.view.settings.SettingsHeader',
    'top.model.FixServerModel',
    'Ext.window.Toast',
    'top.model.lvCombo',
    'Ext.ux.colorpick.Field'

  ],
  layout:{
    type: 'border',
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
  getSource: function(ar) {
    var source = {};
    ar.forEach(function(p){
      var nm = p.name || p.label;
      source[nm+'_color'] =  p.color || SETTINGS.fix.ordersDefault.color;
      source[nm+'_bkg'] = p.bkg || SETTINGS.fix.ordersDefault.bkg;
      source[nm+'_bold'] =  p.bold || SETTINGS.fix.ordersDefault.bold;

    });
    return source;
  },
  getTransactionSource: function() {
    var source = {};
    source.isToday = SETTINGS.transaction.isToday;
    source.from = SETTINGS.transaction.from;
    source.till = SETTINGS.transaction.till;
    return source;
  },
  dateRenderer: function (d) {
  return typeof d === 'string' ? d.split('T').shift() : Ext.date.format(d,'Y-m-d');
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
    sourceConfig.isToday = {
      displayName:STRINGS.get('isToday'),
      editor:  new Ext.grid.CellEditor({
        field: new Ext.form.field.ComboBox({
          editable: false,
          listeners: {
            select: function ( chk, newValue, oldValue, eOpts ){
              var grid = chk.up('grid');
              grid.setProperty('isToday', newValue.data.field1)
              grid.store.filterBy(me.filterCommon, grid);
            }
          },
          store: [[ true, 'Yes'], [false,'No']]
        })
      }),
      type:'boolean'
    },
    sourceConfig.from = {displayName: STRINGS.get('dateFrom'), type:'date', renderer:me.dateRenderer}
    sourceConfig.till = {displayName: STRINGS.get('dateTill'), type:'date', renderer:me.dateRenderer}
    return sourceConfig;
  },

  initComponent:function () {
    var me = this;
    me.tab = 'Orders';
    me.dbparamName = "transactions-" + user_login;
    me.items = [
      {
        title: STRINGS.get('orderColors'),
      //  overflowY: 'auto',
        region: 'center',
        items: [{
          xtype: 'propertygrid',
          sortableColumns: false,
          nameColumnWidth: 180,
          source: me.getSource(SETTINGS.fix.orders),
          sourceConfig: me.getSourceConfig(),
          layout: 'fit',
          listeners: {
          },
          viewConfig:{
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
                  text:'Common'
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
       source = me.up('grid').getSource(),
       holder = me.up('grid').up('panel').up('panel'),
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
      SETTINGS.transaction.isToday = source.isToday;
      SETTINGS.transaction.from = source.from;
      SETTINGS.transaction.till = source.till;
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
      source.setSource(holder.getSource(SETTINGS.fix[nm]));
      SETTINGS.prepareCSS({fix:true});
    } else {
      SETTINGS.transaction.isToday = SETTINGS.userSettings.transaction.isToday;
      SETTINGS.transaction.from = SETTINGS.userSettings.transaction.from;
      SETTINGS.transaction.till = SETTINGS.userSettings.transaction.till;
    }
    top.service.Settings.changed = true;7
  },

  filterCommon : function(record) {
    var propertyName = record.data.name;
    var recIsToday = record.store.findRecord('name', 'isToday');
    return !(recIsToday.data.value && ['from', 'till'].indexOf(propertyName) >=0);
  },

  toggleTab: function(segbtn, btn, pressed) {
   var me = this, grid =  me.up('grid'), holder = grid.up('panel').up('panel');
   if (pressed) {
     me.tab = btn.text;
     if (btn.text === 'Orders') {
       grid.setSource(holder.getSource(SETTINGS.fix.orders));
     } else if (btn.text === 'Trades') {
       grid.setSource(holder.getSource(SETTINGS.fix.trades));
     } else {
       grid.setSource(holder.getTransactionSource());
       grid.store.filterBy(holder.filterCommon, grid);
     }
   }

  }


});
