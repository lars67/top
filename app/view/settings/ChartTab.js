
Ext.define('top.view.settings.ChartTab', {
  extend: 'Ext.panel.Panel',
  alias: 'widget.settingschart',
  bodyPadding: 5,
  border: 0,
  requires: [
    'top.view.settings.SettingsHeader'
  ],
  layout: {
    type: 'vbox',
    align : 'stretch',
    pack:'start'
  },


  initComponent:function () {
    var me = this;
    me.items = [

      Ext.create('top.view.settings.SettingsHeader',{
        data : {
          title : STRINGS.get('chart')+' ' +  STRINGS.get('settings'),
          text :  STRINGS.get('settings.charts.text')
        }
      }),
      {
        xtype: 'checkboxfield',
        name: 'showNewsInChart',
        fieldLabel: STRINGS.get('showNewsInChart'),
        labelWidth : 200,
        padding: '5 0 0 0',
        boxLabel: '',
        listeners:{
          change:function(chk, newValue, oldValue){
            SETTINGS.save(newValue, 'showNewsInChart', 'historyChart');
            WINDOWSMNG.fireEvent('showNewsInChart_changed',newValue);
          },
          afterrender: {
            fn: function(chk) {
              chk.setValue(SETTINGS.historyChart.showNewsInChart);
            },
            delay: 100
          }
        }
      },
      {
        xtype: 'checkboxfield',
        name: 'showTradesInChart',
        fieldLabel: STRINGS.get('showTradesInChart'),
        labelWidth : 200,
        padding: '5 0 0 0',
        boxLabel: '',
        listeners:{
          change:function(chk, newValue, oldValue){
            SETTINGS.save(newValue, 'showTradesInChart', 'historyChart');
            WINDOWSMNG.fireEvent('showTradesInChart_changed',newValue);
          },
          afterrender: {
            fn: function(chk) {
              chk.setValue(SETTINGS.historyChart.showTradesInChart);
            },
            delay: 100
          }
        }
      }

    ]
    this.callParent(arguments);
  }

});
