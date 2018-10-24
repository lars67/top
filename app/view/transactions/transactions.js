Ext.define('top.view.transactions.transactions', {
  extend: 'Ext.grid.Panel',
  mixins: {
    basewindow : 'top.mixins.BaseWindow'
  },
  requires: [
    'Ext.layout.container.Fit',
    'top.view.transactions.transactionsController'
  ],

  viewModel: {
  },
  controller: 'transactions',
  showToolbar: true,
  canAddTabs: true,
  isWindowed: true,
   listeners: {
    render: 'renderHandler'
  },

  initComponent: function() {
    var mapPSStateToFix= {'1':'0','4':'2'};
    var mapPSSideToFix = {'S':'2', 'B': '1'};
    var me = this;
    me.mixins.basewindow.setWinConfig({
      title: STRINGS.get('transactions'),
      iconCls: 'icon-transaction',

      width: 550,
      height: 450,
      animCollapse: false,
      border: false,
      layout: 'fit',
      layoutable: true,
      showLoading: true,
      needSnapshot: true
    });

    Ext.apply(this, {
      viewConfig: {
        getRowClass:function (record, index, rowParams) {
          var isTradeFix = record.data.hasOwnProperty(828),
              isTradePS = record.data.trade_id,
              isTrade = isTradeFix || isTradePS
              s = isTrade ? 'tr_' : 'or_',
              state = isTradePS ? mapPSStateToFix[record.data.State] || record.data.State : record.data.State,
              side =  isTradePS ? mapPSSideToFix[record.data.Side] : record.data.Side
          return Ext.String.format('{0}{1}{2}', s, state, side ? '_'+side : '');
        },
        listeners: {
          rowdblclick : {scope: me.controller, fn: me.controller.rowDblClick},
          itemcontextmenu: {scope: me.controller, fn: me.controller.itemContextMenu}
        }
      },

      tbar: {
        hidden: !me.showToolbar,
        items: [
          {
            xtype: 'button',
            text: null,
            hidden: !me.canAddTabs,
            iconCls: 'icon_add',
            scale: 'small',
            tooltip: STRINGS.get('addNewTab'),
            handler: me.controller.addNewTab,
            scope: me.controller.anchor,
            hidden: true
          },
          {
            xtype: 'segmentedbutton',
            reference: 'transtabs',
            items: me.controller.prepareTabs(),
            listeners: {
              toggle: me.controller.toggleTransactionsTab,
              scope: me.controller
            }
          },
          {
            xtype: 'tbfill'
          },
          {
            iconCls:'icon_tools',
            reference:'settingsButton',
            handler:'settingsButton'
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
