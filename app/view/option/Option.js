Ext.define('top.view.option.Option', {
  extend: 'Ext.grid.Panel',
  mixins: {
    basewindow : 'top.mixins.BaseWindow'
  },

  requires: [
    'Ext.layout.container.Fit',
    'top.view.option.OptionController',
    'top.view.option.OptionModel'
  ],


  viewModel: {
    type: 'option'
  },
  plugins:[
    {
      ptype: 'cellediting',
      clicksToEdit: 1,
      listeners: {
        beforeedit: function(editor, e) {
          var can = (e.rowIdx == 0 && (e.field == "call_lastPrice" || e.field == "call_bid" || e.field == "call_ask")) ||
              ( e.record.data.strike && (e.field == "call_bid" || e.field == "put_bid" || e.field == "call_ask" || e.field == "put_ask"));
          if(can){
            this.cmp.controller.editRowIdx = e.rowIdx;
          }
          return can;
        },
        edit: function(editor, e) {
          e.record.commit();

        }
      }
  }],
  controller: 'option',
  sortableColumns: false,
  showToolbar:true,
  canAddTabs:true,
  isWindowed:true,
  listeners: {
    beforerender: 'beforeRenderHandler',
    render : 'renderHandler',
    afterrender: 'afterRenderHandler'
  },
  viewConfig : {
    getRowClass:function (record, index) {
      if (index == 0) {
        return 'option-underlying-price';
      } else {
        return null;
      }
    }
  },
  initComponent: function() {
    var me = this;
    this.mixins.basewindow.setWinConfig({
      width:900,
      height:600,
      iconCls:'icon-stock',
      animCollapse:false,
      border:false,
      needSnapshot:true,
      showLoading: false,// this.showLoading,
      layoutable:true,
      isWindowed:true,
      title: STRINGS.get('options'),
      layout:'fit'
    });
   Ext.apply(this,
        { tbar:{
          hidden: !me.showToolbar,
          items:[
            {
              xtype:'button',
              text:null,
              hidden: !me.canAddTabs,
              iconCls:'icon_add',
              scale: 'small',
              tooltip:STRINGS.get('addNewTab'),
              handler: me.controller.addNewTab,
              scope: me.controller
            },
            {

              xtype: 'segmentedbutton',
              reference: 'optiontabs',
              items: me.controller.prepareTabs(),
              listeners: {
                toggle: me.controller.toggleOptionTab,
                scope:me.controller
              }
            },
            {
              xtype:'button',
              text:'Change Bid',
              handler: me.controller.addChange,
              scope: me.controller,
              hidden:true
            },
            {
              xtype: 'combobox',
              queryMode: 'local',
              displayField: 'label',
              valueField: 'value',
             // hideTrigger: true, //this will convert the combobox into a textbox
              reference: 'expirations',
              scope: this.controller,
              width: 220,
              fieldLabel: 'Expirations:',
              store : Ext.create('Ext.data.Store', {
                fields: ['label','value'],
                data :[

                ]
              }),
              labelAlign:'right',
              listeners: {
                select: 'selectExpiration'
              }
            },
            {
              xtype:'textfield',
              width: 135,
              value: 30,
              labelAlign:'right',
              labelWidth:70,
              reference: 'volatility',
              listeners: {
                change: 'onChangeVolatility'
              },
              bind: {
                fieldLabel: '{labelVolatility}'
              }
            },
            {
              width: 115,
              labelAlign:'right',
              labelWidth:50,
              xtype:'textfield',
              fieldLabel: 'Yield',
              bind: {
                fieldLabel: '{labelYield}'
              },
              value:10,
              reference: 'yield',
              listeners: {
                change: 'onChangeYield'
              }
            },
            {
              xtype: 'combobox',
              queryMode: 'local',
              displayField: 'label',
              valueField: 'value',
              width: 145,
              labelWidth:50,
              labelAlign:'right',
              bind: {
                fieldLabel: '{labelRoundATM}'
              },
              reference: 'interval',
              scope: this.controller,
              store : Ext.create('Ext.data.Store', {
                fields: ['label','value'],
                data :[
                ]
              }),
              listeners: {
                select: 'onSelectInterval'
              }
            },
            {
              xtype:'tbfill'
            },

            {
              fieldLabel: '',
              labelWidth: 10,
              hidden: !me.canAddTabs,
              trigger1Cls: 'x-form-clear-trigger',
              store: 'top.store.YahooLookupStore',// {type:'yahoolookup'},
              viewModel: 'marketgrid',
              xtype     : 'combobox',
              emptyText : 'Symbol',
              typeAhead : true,
              reference: 'lookupSymbol',
              minChars  : 2,
              triggerAction : 'query',
              hideTrigger   : true,
              displayField  : 'name',
              queryParam:'q',
              valueField  : 'name',
              width:100,
              matchFieldWidth: false,
              listConfig:{
                loadingText:'Searching...',
                emptyText:'No matching posts found.',
                width:400,
                getInnerTpl:function () {
                  return '<div style="overflow:hidden"><div style="background:url('+CONTROLLER.resourcePath+'/Images/Flags/16x16/{country}.png) left center no-repeat;padding-left:18px;float:left;overflow:hidden;white-space:nowrap; width:100px">{symbol}</div><div style="text-overflow: ellipsis;overflow:hidden;white-space:nowrap;padding;float:left;width:200px">{name}</div><div style="overflow:hidden;float:right;width:80px;color:#BBB;text-align:right">{exch}</span></div></div>';
                }
              },
              listeners:{
                select:'lookupSymbolHandler',
                beforequery:'beforequeryLookupSymbol'
              }
            },
            {
              icon: 'resources/images/chart_line.png',
              enableToggle: true,
              xtype: 'button',
              enableToggle:true,
              reference: 'btnShowChart',
            // disabled:true,
              handler:'showChart'
            },
            {
              xtype:'button',
              enableToggle: true,
              scale: 'small',
              tooltip:STRINGS.get('slave'),
              text:null,
              reference: 'btnDynamic',
              iconCls:'icon-slave',
              componentCls: 'dynamic-button',
              hidden:!me.isWindowed,
              scope: me.controller,
              handler: function (btn) {
                me.controller.setDynamic(btn.pressed);
              }
            }
          ]
        }
        });
    me.controller.prepareGrid();
    me.callParent(arguments);

  }
});