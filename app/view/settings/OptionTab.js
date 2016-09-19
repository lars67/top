Ext.define('top.view.settings.OptionTab', {
  extend: 'Ext.panel.Panel',
  alias: 'widget.optiontab',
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

  getSource: function(parOption) {
    var source = {
          baseValue:  parOption.baseValue || SETTINGS.option.baseValue,
          baseColor: parOption.baseColor || SETTINGS.option.baseColor,
    }
    return source;
  },

  getSourceConfig: function() {
    var me = this,
        ar = [['call_bid', STRINGS.get('bid')],
          ['call_ask', STRINGS.get('offer')],
          ['call_lastPrice', STRINGS.get('last')],
          ['call_own', STRINGS.get('ownPrice')]],
        sourceConfig = {
          baseValue: {
            editor: Ext.create('Ext.form.ComboBox', {
              fieldLabel: STRINGS.get('baseValue'),
              displayField: 'text',
              valueField: 'value',
              store : new Ext.data.ArrayStore({
                data : ar,
                fields : ['value', 'text']
              }),
              queryMode: 'local',
              typeAhead: true
            }),
            renderer: function(v){
              v = ar.find( function(itm) {
                return v == itm[0];
              });
              return v[1];
            }
          },
          baseColor: {renderer: this.colorRenderer, editor: { xtype: 'colorfield', selectOnFocus: true }}
        }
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
          source: me.getSource(SETTINGS.option),
          sourceConfig: me.getSourceConfig(),
          layout: 'fit',
          tbar: [
            {
              xtype:'tbfill'
            },
            {
              text:'Save',
              handler: me.saveOptionSettings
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

  saveOptionSettings: function(){
    var me = this, source = me.up('grid').getSource();
    SETTINGS.option.baseValue = source['baseValue'];
    SETTINGS.option.baseColor = source['baseColor'];

    SETTINGS.prepareCSS({option:true});
    WINDOWSMNG.fireEvent('settings_option');
    top.service.Settings.changed = true;

  },
/*
 baseValue: "call_bid",
 baseColor: "#849AB5",
 volatility:30,
 yield:10,
 interval: 0
 */
  loadDefault: function() {
    var me = this, source = me.up('grid');
    /*SETTINGS.userSettings.option[nm].forEach(function(s){
      delete s.id
      var sNew = {};
      Ext.apply(sNew, s);
      SETTINGS.fix[nm].push(s);
    });*/
    source.setSource(source.getSource(SETTINGS.option));
    SETTINGS.prepareCSS({option:true});
    WINDOWSMNG.fireEvent('settings_option');
    top.service.Settings.changed = true;
  },




});
