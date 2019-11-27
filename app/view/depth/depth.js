Ext.define('top.view.depth.depth', {
  extend: 'Ext.grid.Panel',
  mixins: {
    basewindow : 'top.mixins.BaseWindow'
  },
  requires: [
    'Ext.layout.container.Fit',
    'top.view.depth.depthController',
  ],

  viewModel: {
  },

  controller: 'depth',

  showToolbar:true,
  canAddTabs:true,
  isWindowed:true,
  listeners: {
    render : 'renderHandler'

  },
  initComponent: function() {
    var me = this;
    me.mixins.basewindow.setWinConfig({
      title: STRINGS.get('depth'),
      iconCls:'icon-order_depth',

      width:550,
      height:450,
      animCollapse:false,
      border:false,
      layout:'fit',
      layoutable:true,
      needSnapshot:true


    });

    Ext.apply(this, {

      tbar:{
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
            reference: 'depthtabs',
            items: me.controller.prepareTabs(),
            listeners: {
              toggle: me.controller.toggleDepthTab,
              scope:me.controller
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
                  width:400,
                  getInnerTpl:function () {
                      //return '<div style="overflow:hidden"><div style="background:url('+CONTROLLER.resourcePath+'/Images/Flags/16x16/{country}.png) left center no-repeat;padding-left:18px;float:left;overflow:hidden;white-space:nowrap; width:100px">{symbol}</div><div style="text-overflow: ellipsis;overflow:hidden;white-space:nowrap;padding;float:left;width:200px">{name}</div><div style="overflow:hidden;float:right;width:80px;color:#BBB;text-align:right">{exch}</span></div></div>';
                      return '<div style="display:table;width:100%" class="top_symbol_lookup_{exch}">'+
                          '<div style="background:url('+CONTROLLER.resourcePath+'/Images/Flags/16x16/{country}.png) left center no-repeat;padding-left:18px;text-overflow: ellipsis;overflow:hidden;white-space:nowrap;dispaly:table-cell; width:80px">{displaySymbol}</div>' +
                          '<div style="text-overflow: ellipsis;overflow:hidden;display:table-cell;text-align:left;white-space: nowrap;width: 200px;min-width:200px;max-width:200px">{name}</div>' +
                          '<div style="display:table-cell;overflow:hidden;width:80px;color:{clr};text-align:right">' +
                          "<tpl if='src == \"iex\"'>" +
                          '<svg viewBox="0 0 5 5" style="{groupHide};width: 16px; height: 16px; margin-right: 5px; vertical-align: middle; background-color: rgb(255, 210, 110);"><path d="M0,0v5h5V0H0z M4,4H2V3H1V1h3V4z" fill="#ffa200"></path></svg>{server}</div>' +
                          "<tpl elseif='src == \"\"'>" +
                          '<img src="resources/images/yahoo.jpg" style="display:{fix}"/>{server}</div>' +
                          '</tpl>' +
                          '<div style="display:table-cell;overflow:hidden;width:80px;color:{clr};text-align:right">{exch}</div></div>';

                  }
              },
              listeners:{
                  select:'lookupSymbolHandler',

              }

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
