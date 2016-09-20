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

  fixColor: function (c) {
    if(c[0] == '#'){
      return c.substring(1);
    } else {
      return c;
    }
  },
  getSource: function(parOption) {
    var me = this;
    function toBool(b) {
      if(b && typeof b === 'string' && b.toLowerCase()=='false')
        return false;
      else
        return !!b;
    }
    var source = {
          baseValue:  parOption.baseValue || SETTINGS.option.baseValue,
          baseColor: me.fixColor(parOption.baseColor || SETTINGS.option.baseColor),
          delay : parOption.delay || SETTINGS.option.delay,
          underlyingColor: me.fixColor(parOption.underlyingColor || SETTINGS.option.underlyingColor),
          underlyingBold: toBool(parOption.underlyingBold || SETTINGS.option.underlyingBold),
          underlyingBkg: me.fixColor(parOption.underlyingBkg || SETTINGS.option.underlyingBkg),
          outMoneyColor: me.fixColor(parOption.outMoneyColor || SETTINGS.option.outMoneyColor),
          outMoneyBold: toBool(parOption.outMoneyBold || SETTINGS.option.outMoneyBold),
          outMoneyBkg: me.fixColor(parOption.outMoneyBkg || SETTINGS.option.outMoneyBkg)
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
            displayName: STRINGS.get('baseValue'),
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
          baseColor: {renderer: this.colorRenderer, editor: { xtype: 'colorfield', selectOnFocus: true },
            displayName: STRINGS.get('baseColor'),
          },
          delay : {displayName: STRINGS.get('optionRequestDelay')},
          underlyingColor:{renderer: this.colorRenderer, displayName: STRINGS.get('underlyingColor'),
            editor: { xtype: 'colorfield', selectOnFocus: true }},
          underlyingBold:{ displayName: STRINGS.get('underlyingBold'), type:'boolean'},
          underlyingBkg:{renderer: this.colorRenderer, displayName: STRINGS.get('underlyingBkg'),
            editor: { xtype: 'colorfield', selectOnFocus: true }},
          outMoneyColor:{renderer: this.colorRenderer, displayName: STRINGS.get('outMoneyColor'),
                editor: { xtype: 'colorfield', selectOnFocus: true }},
          outMoneyBold:{ displayName: STRINGS.get('outMoneyBold'), type:'boolean'},
          outMoneyBkg:{renderer: this.colorRenderer, displayName: STRINGS.get('outMoneyBkg'),
                editor: { xtype: 'colorfield', selectOnFocus: true }}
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
    SETTINGS.option.delay = source['delay'];
    SETTINGS.option.underlyingColor = source['underlyingColor'];
    SETTINGS.option.underlyingBold = source['underlyingBold'];
    SETTINGS.option.underlyingBkg = source['underlyingBkg'];
    SETTINGS.option.outMoneyColor = source['outMoneyColor'];
    SETTINGS.option.outMoneyBold = source['outMoneyBold'];
    SETTINGS.option.outMoneyBkg = source['outMoneyBkg'];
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
    source.setSource(source.up('panel').up('panel').getSource(SETTINGS.userSettings.option));
    SETTINGS.prepareCSS({option:true});
    WINDOWSMNG.fireEvent('settings_option');
    top.service.Settings.changed = true;
  },




});
