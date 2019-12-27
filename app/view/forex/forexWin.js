Ext.define("top.view.forex.ForexWin", {
  "extend": "Ext.panel.Panel",
  "controller": "forex",
  "viewModel": {
    "type": "forex"
  },
  mixins: {
    basewindow : 'top.mixins.BaseWindow'
  },
  requires: ['top.view.forex.ForexWinController', 'top.view.forex.ForexWinModel'],
  autoScroll: true,
  tbar: [
    {
      xtype: 'combobox',
      fieldLabel: '',
     // store: 'top.store.YahooLookupStore',
      viewModel: 'marketgrid',
      emptyText: 'Lookup',
      typeAhead: true,
      reference: 'symbols',
      minChars: 2,
      triggerAction: 'query',
      hideTrigger: true,
      displayField: 'name',
      queryParam: 'q',//query',
      valueField: 'name',
      labelWidth: 10,
      width: 100,
      matchFieldWidth: false,
      listConfig: {
        loadingText: 'Searching...',
        emptyText: 'No matching posts found.',
            getInnerTpl:function () {
          return '<div style="display:table;width:100%" class="top_symbol_lookup_{exch}">'+
              '<div style="background:url('+CONTROLLER.resourcePath+'/Images/Flags/16x16/{country}.png) left center no-repeat;padding-left:18px;text-overflow: ellipsis;overflow:hidden;white-space:nowrap;dispaly:table-cell; width:80px">{displaySymbol}</div>' +
              '<div style="text-overflow: ellipsis;overflow:hidden;display:table-cell;text-align:left;white-space: nowrap;width: 200px;min-width:200px;max-width:200px">{name}</div>' +
              '<div style="display:table-cell;overflow:hidden;width:80px;color:{clr};text-align:right">' +
              "<tpl if='yahoo'>" +
              '<img src="resources/images/topFeedInternet.jpg" style="vertical-align: middle;"/>{server}</div>' +
              "<tpl elseif='src == \"iex\"'>" +
              '<svg viewBox="0 0 5 5" style="{groupHide};width: 16px; height: 16px; vertical-align: middle; background-color: rgb(255, 210, 110);"><path d="M0,0v5h5V0H0z M4,4H2V3H1V1h3V4z" fill="#ffa200"></path></svg>{server}</div>' +
              "<tpl else>" +
              '<img src="resources/images/topLogoFIX.png" style="vertical-align: middle;" />{server}</div>' +
              '</tpl>' +
              '<div style="display:table-cell;overflow:hidden;width:80px;color:{clr};text-align:right">{exchange}</div></div>';

        }

      },
      listeners: {
        select: 'lookupSymbolHandler',
        collapse:  'collapseLookupSymbolHandler',
        beforequery:'beforequeryLookupSymbol'
      }


     /*{
     xtype:'checkbox',
     labelWidth: 70,
     labelAlign:'right',
     reference: 'armed',
     bind: {
     fieldLabel: '{labelArmed}'
     },
     boxLabel: '',
     }*/

    }
/*
     {
     xtype: 'button',
     text: 'Update 1,1',
     handler: 'testUpdate',
     hidden:true
     }
     */
  ],
  items: [{
    xtype: 'dataview',
    reference: 'tradetile',
   /*plugins : [
      Ext.create('Ext.ux.DataView.Animated', {
        duration  : 1000,
        idPropery: 'Symbol'
      })
    ],*/
    tpl: [
      '<tpl for=".">',
      '<div class="tt-item"> \
          <header class="tt-header"> \
              <div class="tt-header-text">\
                  <b>{Name}</b> \
              </div> \
              <div class="tt-header-text"> \
              </div>\
          </header>      \
          <div class="tt-body-holder"> \
              <div class="tt-body"> \
                  <button type="button" class="tt-button-operation tt-operation-button-left-{LeftColor} tt-value-{LeftDir}" > \
                      <span class="tt-button-operation-text">Bid</span> \
                      <span class="tt-dir-left tt-arrow-{LeftDir}"></span> \
                      <p class="tt-value-center">  \
                          <sub class="tt-value-left">{BidLeft}</sub> \
                          <span>{BidCenter}</span> \
                          <sub class="tt-value-right">{BidRight}</sub></p> \
                      <span class="tt-operation-detail">Sell <span class="tt-currency">{Currency}</span></span> \
                  </button> \
                  <div class="tt-spread-holder"> \
                      <sub class="tt-spread-text">{Spread}</sub> \
                      <img src="Images/Flags/50x50/{CountryName1}.png" class="tt-spread-flag"/> \
                      <img src="Images/Flags/50x50/{CountryName2}.png" class="tt-spread-flag" style="left:0px"/> \
                  </div> \
                  <button type="button" class="tt-button-operation tt-operation-button-right-{RightColor} tt-value-{RightDir}"> \
                      <span class="tt-button-operation-text" style="text-align:right; right: 4px;">Ask</span> \
                      <span class="tt-dir-right tt-arrow-{RightDir}"></span> \
                      <p class="tt-value-center"> \
                          <sub class="tt-value-left">{AskLeft}</sub> \
                          <span>{AskCenter}</span> \
                          <sub class="tt-value-right">{AskRight}</sub></p> \
                      <span class="tt-operation-detail">Buy <span class="tt-currency">{Currency}</span></span> \
                  </button> \
              </div> \
              <div style="width:100%;position:relative"> \
          <a href="#" class="tt-left tt-left-{LeftColor}Button">Sell</a> \
              <a href="#" class="tt-right tt-right-{RightColor}Button">Buy</a> \
              <div class="tt-header-select-editable" style="width: 180.75px;margin:auto;margin-top:5px;"> \
                  <select onchange="this.nextElementSibling.value=this.options[this.selectedIndex].innerHTML" class="tt-select-value"> \
                      <option value="1000">1,000.00</option> \
                      <option value="5000">5,000.00</option> \
                      <option value="10000">10,000.00</option> \
                      <option value="25000">25,000.00</option> \
                      <option value="50000">50,000.00</option> \
                      <option value="100000">100,000.00</option> \
                      <option value="250000">250,000.00</option> \
                  </select> \
                  <input type="text" placeholder="Amount..." value="25,000" class="tt-header-input"  style="width: 160.75px;padding:0;margin-left:2px; margin-top:1px " /> \
              </div> \
              </div> \
          </div> \
      </div>',
      '</tpl>'],

    listeners: {
      resize: 'resizeHandler',
      boxready: 'boxreadyHandler',
      render: 'renderHandler',
      itemcontextmenu: 'itemContextMenu',
      contextmenu: 'itemContextMenu'

    },
    itemSelector: 'div.tt-item',
    singleSelect: true


  }
  ],

  initComponent: function () {
    var me = this;
    this.isOneSymbol = false;
    this.fixSymbols = [];
    this.symbols = this.symbols || "+EURUSD:FX+EURCAD:FX+EURGBP:FX";
    this.mixins.basewindow.setWinConfig({
      width:800,
      height:500,
      iconCls:'icon-tradingbox',
      animCollapse:false,
      border:false,
      needSnapshot:true,
       layoutable:true,
      isWindowed:true,
      title: STRINGS.get('forex'),
      layout:'fit'
    });

    var cbStore = Ext.create('top.store.YahooLookupStore');
    Ext.apply(me.tbar[0], {
      store : cbStore
    });
    me.items[0].store = Ext.create('Ext.data.Store', {
          autoLoad: false,
          fields: ['BidLeft', 'BidCenter', 'BidRight', 'AskLeft', 'AskCenter', 'AskRight', 'Currency', 'Spread', 'Name', 'CountryName1', 'CountryName2'],
          data: []

        }
    );
    me.setLoading(false);
    me.on('viewready', function () {
      me.view.up('window').setIconCls('icon-tradingbox');
    })


    this.callParent(arguments);
    cbStore.setYahooFilter('C');
  }
})
