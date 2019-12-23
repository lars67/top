Ext.define('top.view.settings.IEXTab', {
  extend: 'Ext.panel.Panel',
  alias: 'widget.iextab',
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
          title : STRINGS.get('iex')+' ' +  STRINGS.get('settings'),
          text :  STRINGS.get('settings.iex.text')
        }
      }),
      {
        xtype:'propertygrid',
        sortableColumns: false,
        nameColumnWidth: 250,
        source: {
          frequencyPrice: SETTINGS.iex.frequencyPrice,
          frequencyDownload: SETTINGS.iex.frequencyDownload
        },
        sourceConfig: {
            frequencyPrice: {
                    displayName: STRINGS.get('iexFrequencyPrice')
            },
            frequencyDownload: {
                    displayName: STRINGS.get('iexFrequencyDownload')
            }
        },
          layout: 'fit',
          tbar: [
              {
                  xtype:'tbfill'
              },
              {
                  text:'Save',
                  handler: me.saveIEXSettings
              }

          ],

       },
      {
        html: '<p/><hr/><p/>'
      },
      {
        xtype: 'panel',
        layout: 'hbox',
        border: false,
        align: 'end',
        items: [
          {
            xtype: 'button',
            text: STRINGS.get('loadInstruments'),
            width: 150,
            hidden: true,
            handler: function(){
              me.setLoading(true);
              CONTROLLER.iEXInstrumentService.loadInstruments(true, function(isError, len){
                  if(len) {
                      CONTROLLER.showNotification('' ,'Instruments', 'Loaded <b>' + len + '</b> instruments',  3000);
                  }
                  me.setLoading(false);
              })


            }
          }]
      },
      {
            html: '<div style="text-align:right;padding:10px;margin-top:10px;"><a href="https://iextrading.com/api-exhibit-a/"><svg viewBox="0 0 5 5" fill="#ffa200" style="width: 3.125rem; height: 3.125rem; background-color :#ffd26e"> \
                      <path d="M0,0v5h5V0H0z M4,4H2V3H1V1h3V4z"></path> \
                    </svg><span style="padding-left:15px;">Terms of IEX service</span></a></div>'
      }

    ];

    this.callParent(arguments);
  },

    saveIEXSettings: function(){
        var me = this, source = me.up('grid').getSource();
        SETTINGS.iex.frequencyDownload = source['frequencyDownload'];
        SETTINGS.iex.frequencyPrice = source['frequencyPrice'];
        WINDOWSMNG.fireEvent('settings_option');
        top.service.Settings.changed = true;
    },


});
