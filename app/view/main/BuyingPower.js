Ext.define('top.view.main.BuyingPower', {
  extend: 'Ext.toolbar.TextItem',
  alias: 'widget.buying-power',
  id: 'buying-power',
  NA : 'N/A',
  initComponent: function () {
    me = this;
    me.value = 'N/A'
    function setHtml(value){
      var delta = me.value !== me.NA ? me.value < value ? 'up' : 'down' : '';
      me.value = value
      me.setHtml(Ext.String.format('<span style="display:table;"><span class="buyingPowerCell buyingPower {2}Color market-grid-cell-{1}">Balance: <b>{0}</b></span>{3}</span>'
         , value, delta, delta, me.img));
      var tip = Ext.create('Ext.tip.ToolTip', {
        target: me.getEl(),
        html: '<div class="buyingPowerTooltip"><h3>Your buying power is curently USD '+me.value+'</h3></div>'
      });
    }

    function subscribe() {
      if (!CONTROLLER.defaultPortfolioObserver) {
        Ext.defer(subscribe, 1000);
        return;
      }
      CONTROLLER.defaultPortfolioObserver.invested_pc && setHtml(CONTROLLER.defaultPortfolioObserver.invested_pc);
      CONTROLLER.defaultPortfolioObserver.on('buyingPower', function (invested_pc, pid) {
          if(me.pid !== pid && CONTROLLER.psService.portfolios) {
            me.pid = pid;
            var portfolio = CONTROLLER.psService.portfolios.find(function(p){
              return p.portfolio_id === pid
            });
            var currency = portfolio.currency;
            me.img= currency ? Ext.String.format('<img class="buyingPowerCell" src="Images/Flags/50x50/{0}.png"></img>',
                CONTROLLER.psService.getCountryByCurrency(currency).replace(" ", "-")) : '';

          }
          setHtml(invested_pc);
      }, me)

    }
    subscribe();
    me.callParent(arguments);
    Ext.defer(function(){
      if(me.value === me.NA){
        setHtml(me.NA);
      }
    }, 1000)

  },

});