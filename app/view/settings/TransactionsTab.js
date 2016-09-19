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
    return sourceConfig;
  },

  initComponent:function () {
    var me = this;
    me.dbparamName = "transactions-" + user_login;
    me.items = [
      {
        title: STRINGS.get('orderColors'),
      //  overflowY: 'auto',
        region: 'center',
        layout: 'fit',
        items: [{
          xtype: 'propertygrid',
          sortableColumns: false,
          nameColumnWidth: 180,
          source: me.getSource(SETTINGS.fix.orders),
          sourceConfig: me.getSourceConfig(),
          layout: 'fit',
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
  },

  saveOrderSettings: function(){
    var me = this, source = me.up('grid').getSource();
    SETTINGS.fix.orders.forEach(function(p){
      var nm = p.name || p.label;
      p.color = source[nm+'_color'];
      p.bkg = source[nm+'_bkg'];
      p.bold = source[nm+'_bold'];

    });
    SETTINGS.prepareCSS({fix:true});
    top.service.Settings.changed = true;

  },

  loadDefault: function() {
    var me = this, source = me.up('grid'), holder = source.up('panel').up('panel'),
        tabs = source.down('toolbar').getComponent('tabs'),
        pressed = tabs.down('[pressed=true]'),
        nm = pressed.text == 'Orders' ? 'orders' : 'trades';
    SETTINGS.fix[nm] = [];
    SETTINGS.userSettings.fix[nm].forEach(function(s){
      delete s.id
      var sNew = {};
      Ext.apply(sNew, s);
      SETTINGS.fix[nm].push(s);
    });
    source.setSource(holder.getSource(SETTINGS.fix[nm]));
    SETTINGS.prepareCSS({fix:true});
    top.service.Settings.changed = true;
  },

  toggleTab: function(segbtn, btn, pressed) {
   var me = this, source = me.up('grid'), holder = source.up('panel').up('panel');
   if (pressed) {
     if (btn.text === 'Orders') {
       source.setSource(holder.getSource(SETTINGS.fix.orders));
     } else {
       source.setSource(holder.getSource(SETTINGS.fix.trades));
     }
   }
  }


});
