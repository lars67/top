Ext.define("top.view.forex.ForexOneWin", {
  "extend": "Ext.panel.Panel",
  "controller": "forex",
  "viewModel": {
    "type": "forex"
  },
  mixins: {
    basewindow : 'top.mixins.BaseWindow'
  },
  requires: ['top.view.forex.ForexWinController', 'top.view.forex.ForexWinModel'],
  autoScroll: false,

  items: [{
    xtype: 'dataview',
    reference: 'tradetile',
    tpl: [
      '<tpl for=".">',
      '<div class="tt-item one"> \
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
      resize: 'resizeHandlerOne',
      boxready: 'boxreadyHandler',
      render: 'renderHandler'
    },
    itemSelector: 'div.tt-item'

  }
  ],

  initComponent: function () {
    var me = this;
    this.isOneSymbol = true;
    if (this.record) {
      this.symbols = this.record.Symbol;
    }
    this.fixSymbols = [];
    this.mixins.basewindow.setWinConfig({
      width:400,
      height:190,
      iconCls:'icon-tradingbox',
      animCollapse:false,
      border:false,
      needSnapshot:true,
      //resizable: false,
      layoutable:true,
      isWindowed:true,
      title: STRINGS.get('forex'),
      layout:'fit'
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
  }
})