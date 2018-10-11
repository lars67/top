Ext.define('top.view.settings.MarketGridTab', {
extend: 'Ext.panel.Panel',
    alias: 'widget.settingsmarketgrid',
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
                title : STRINGS.get('marketGrid')+' ' +  STRINGS.get('settings'),
                text :  STRINGS.get('settings.marketgrid.text')
            }
        }),
      {
        xtype: 'combobox',
        displayField:'label',
        valueField:'value',
        labelWidth:154,
        fieldLabel:STRINGS.get('blinking'),
        queryMode:'local',
        store :Ext.create('Ext.data.Store', {
          model:'top.model.lvCombo',
          data : [
            {value:0, label:STRINGS.get('noBlink')},
            {value:1, label:STRINGS.get('blink')},
            {value:2, label:STRINGS.get('gradientBlink')}]

        }),
        value : SETTINGS.marketgrid.blinking,
        listeners:{
          select:function (combo, record, ndex) {
            SETTINGS.save(record.data.value, 'blinking', 'marketgrid');
            WINDOWSMNG.fireEvent('marketGridBlinkingChanged', record.data.value);
          }

        }
      },
        {
            xtype: 'checkboxfield',
            name: 'questionOnGroupSwitch',
            fieldLabel: STRINGS.get('askQuestionGroupSwitching'),
            labelWidth : 200,
            padding: '5 0 0 0',
            boxLabel: '',
            listeners:{
                change:function(chk, newValue, oldValue){
                  SETTINGS.save(newValue, 'questionOnGroupSwitch', 'marketgrid');
                },
                afterrender: {
                    fn: function(chk) {
                        chk.setValue(SETTINGS.marketgrid.questionOnGroupSwitch);
                    },
                    delay: 100
                }
            }
        },
        {
            xtype: 'button',
            label: STRINGS.get('clearSectorCache'),
            padding: '5 0 0 200',
            handler: function(){
                top.service.SymbolSector.cachedSectors = {};
                DB.deleteParam('symbolSectors');
            }
        }
    ]
    this.callParent(arguments);
}

});
