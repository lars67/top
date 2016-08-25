Ext.define('top.view.transactions.transactions', {
  extend: 'Ext.grid.Panel',
  mixins: {
    basewindow : 'top.mixins.BaseWindow'
  },
  requires: [
    'Ext.layout.container.Fit',
    'top.view.transactions.transactionsController',
  ],

  viewModel: {
  },
  controller: 'transactions',
  showToolbar:true,
  canAddTabs:true,
  isWindowed:true,
  listeners: {
    render: 'renderHandler'
  },

  initComponent: function() {
    var me = this;
    me.mixins.basewindow.setWinConfig({
      title: STRINGS.get('transactions'),
      iconCls:'icon-transaction',

      width:550,
      height:450,
      animCollapse:false,
      border:false,
      layout:'fit',
      layoutable:true,
      showLoading:true,
      needSnapshot:true
    });

    Ext.apply(this, {
      viewConfig: {
        getRowClass:function (record, index, rowParams) {
          var isTrade = record.data.hasOwnProperty(828),
              s = isTrade ? 'tr_' : 'or_',
              state = record.data[isTrade ? 828 :39] ,
              side =   record.data[54] == 'buy' ? 1 : 2;
          return Ext.String.format('{0}{1}{2}', s, state, side ? '_'+side: '');
        },
        listeners: {
          rowdblclick : {scope: me.controller, fn: me.controller.rowDblClick},
          itemcontextmenu: {scope: me.controller, fn: me.controller.itemContextMenu}
        }
      },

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
            scope: me.controller.anchor,
            hidden:true
          },
          {
            xtype: 'segmentedbutton',
            reference: 'transtabs',
            items: me.controller.prepareTabs(),
            listeners: {
              toggle: me.controller.toggleTransactionsTab,
              scope:me.controller
            }
          },
          {
            xtype:'tbfill'
          },

        ]

      }

    });
    me.controller.prepareGrid();
    me.callParent(arguments);
  }
});
