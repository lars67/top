Ext.define("top.view.order.staticOrderWin", {
  "extend": "Ext.panel.Panel",
  "controller": "order-staticorderwin",
  "requires" : [
    "Ext.form.field.ComboBox",
    "Ext.form.field.Checkbox",
    "Ext.form.field.Date",
    "top.view.order.staticOrderWinController"],
  resizeHandles: 'w e',
  layout: 'border',
  listeners: {
    afterRender: 'afterRenderHandler'
  },
  "viewModel": {
    "type": "order-orderwin"
  },
  mixins: {
    basewindow : 'top.mixins.BaseWindow'
  },

  defaults: {margins: '0 0 5 0'},
  html: "<span class='static-order-prefix'>INFO: </span><span id='static-order-ticker' class='static-order-ticker'></span>",
  //xtype: "panel",
  border: 0,
  layout: 'fit',

  bbar : {
    defaultButtonUI: 'default',
    items : [
      {
        xtype: 'button',
        cls: 'buyBtn',
        enableToggle: true,
        reference: 'buyBtn',
        toggleGroup: 'oper',
        bind : {
          text: '{labelBuy}'
        },
        pressed: true,
        width: 60,
        scope: this.controller,
        listeners : {
          toggle: 'toggleOrderBuy'
        }

      },
      {
        xtype: 'button',
        cls: 'sellBtn',
        enableToggle: true,
        toggleGroup: 'oper',
        reference: 'sellBtn',
        width: 60,
        bind : {
          text: '{labelSell}'
        },
        scope: this.controller,
        listeners : {
          toggle: 'toggleOrderSell'
        }

      },
      {xtype: 'tbfill'},

      {
        reference: 'orderType',
        xtype: 'combo',
        displayField: 'label',
        valueField: 'value',
        bind : {
          value : '{type}'
        },
        labelWidth: 0,
        width: 75,
        queryMode: 'local',
        editable: false
      },
      {
        xtype: 'textfield',
        reference: 'ows_vol',
        itemId: 'vol',
        width: 70
      },
      {
        xtype: 'textfield',
        reference: 'ows_price',
        name: 'price',
        itemId: 'price',
        width: 70
      },
      {
        reference: 'tifs_combo',
        xtype: 'combo',
        displayField: 'label',
        valueField: 'value',
        labelWidth: 0,
        width: 60,
        publishes: 'value',
        bind : {
          value : '{tif}'

        },
        queryMode: 'local',
        editable: false
      },
      {
        bind : {
          value : '{portfolio}'
        },
        xtype: 'combobox',
        labelWidth: 0,
        allowBlank: false,
        padding: '2 5',
        width: 90,
        reference: 'portfolios',
        displayField: 'portfolio',
        labelField: 'portfolio',
        valueField: 'value',

        editable: false,


      },
      {
        bind : {
          value : '{exchange}'
        },
        xtype: 'combobox',
        labelWidth: 0,
        allowBlank: false,
        padding: '2 5',
        width: 90,
        reference: 'exchange',
        displayField: 'exchange',
        labelField: 'exchange',
        valueField: 'exchange',

        editable: false,
        listConfig: {
          getInnerTpl: function (displayField) {
            return '{server}';
          }
        }

      },
      {

        xtype: 'button',
        width: 60,
        reference: 'sendBtn',
        bind : {
          disabled: '{noRecord}',
          text: '{labelSend}'
        },
        //scope: this.controller,
        ctCls: 'x-btn-over',
        handler: 'sendOrder1'
      }


    ]},


  initComponent: function () {
    var me = this;
    me.ows_vol = me.bbar.items[4].id = "ows_vol" + Ext.id();
    me.ows_price = me.bbar.items[5].id = "ows_price" + Ext.id();

    me.mixins.basewindow.setWinConfig({
          width: 750,
          height: 100,
          title: STRINGS.get('staticOrder'),
          iconCls: 'icon-order',
          maximizable: false,
          needSnapshot: true,
          showLoading: false,
          resizable: false,
          resizeHandles: 'w e',
          layoutable: true,
          isWindowed: true,
          layout: 'fit'
        }
    );
    this.callParent(arguments);
  }
});
