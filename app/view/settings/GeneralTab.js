Ext.define('top.view.settings.GeneralTab', {
  extend: 'Ext.panel.Panel',
  alias: 'widget.generaltab',
  bodyPadding: 5,
  border: 0,
  requires: [
    'top.view.settings.SettingsHeader'
  ],
  layout: {
    type: 'vbox',
    align: 'stretch',
    pack: 'start'
  },


  initComponent: function () {
    var me = this;
    me.items = [

      Ext.create('top.view.settings.SettingsHeader', {
        data: {
          title: STRINGS.get('general') + ' ' + STRINGS.get('settings'),
          text: STRINGS.get('settings.general.text')
        }
      }),
      {
        xtype: 'propertygrid',
        nameColumnWidth: 150,
        source: {
          "defaultVolume": SETTINGS.general.defaultVolume
        },
        sourceConfig: {
          defaultVolume: {
            displayName: 'Order Default Volume'
          }
        },
        listeners:{
          propertychange :function( source , recordId , value , oldValue , eOpts ){
            SETTINGS.save(value, 'defaultVolume', 'general');
          }
        }
       }

    ]
    this.callParent(arguments);
  }

  });
