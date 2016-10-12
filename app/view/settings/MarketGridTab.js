/**
 * Created by Victor on 19.08.2015.
 */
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
