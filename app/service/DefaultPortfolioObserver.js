Ext.define('top.service.DefaultPortfolioObserver', {
  extend:'Ext.util.Observable',
  requires: ['top.service.DataSubscriber'],

  constructor: function (config) {
      var me = this;
      me.superclass.constructor.call(
          this
      );
    Ext.defer(function(){
      me.start();
    }, 1000)

  },

  start: function () {
    var me = this;
    me.portfolio_id = SETTINGS.portfolio.defaultPortfolio;
    if (me.portfolio_id) {
      me.observe();
    }
    if (!me.subsribed) {
      WINDOWSMNG.on('portfolioGridChanged', me.portfolioGridChanged, me);
      me.subsribed = true;
    }

  },


  portfolioGridChanged: function () {
    var me = this;
    console.log(SETTINGS.portfolio);
    if (me.portfolio_id !== SETTINGS.portfolio.defaultPortfolio) {
      me.start();
    }

  },

  observe: function () {
    var me = this,
        isNotFirst = false;

    var params = {
          PORTFOLIO_ID: me.portfolio_id, WHAT: 'ALL', REQUEST_TYPE: 0, TIMEOUT: 10,
          MARKET_PRICE: SETTINGS.portfolio.marketPrice, BASE_PRICE: SETTINGS.portfolio.basePrice
        },
        subParams = Object.assign({}, params, {REQUEST_TYPE: 1});
    if (!me.dsPortfolios) {
      me.portfolioContentProcessBinded = me.portfolioContentProcess.bind(me);
      me.dsPortfoliosConfig = {
        load: 'PORTFOLIO_POSITIONS',
        loadParams: params,
        loadCallback: function (data) {
          if (!me.closing) {
            if (data && data.length > 0) {
              me.portfolioContentProcessBinded(data);
            }
         }
        },
        subscribe: 'PORTFOLIO_POSITIONS',
        subscribeParams: subParams,
        subscribeCallback: function (data, oper) {
          if (data && data.length > 0) {
            if (isNotFirst) {
              me.portfolioContentProcessBinded(data, oper);
            }
            isNotFirst = true;
          }
        },
        unsubscribe: 'PORTFOLIO_POSITIONS',
        unsubscribeParams: {REQUEST_TYPE: 2, PORTFOLIO_ID: me.portfolio_id}
      };
      me.dsPortfolios = Ext.create('top.service.DataSubscriber');
    } else {
      me.dsPortfolios.remove(me.dsPortfoliosConfig);
      me.dsPortfoliosConfig.loadParams = params;
      me.dsPortfoliosConfig.subscribeParams = subParams;
    }
    me.dsPortfolios.subscribe(me.dsPortfoliosConfig, {});
  },

  //row position_id="-1" type="20" contract="PAB" currency="USD" invested="28300.000" invested_pc="28300.000"/>
  portfolioContentProcess: function (data, oper) {
    var me = this;
    row1 = data.find(function(row){
       return row.position_id === '-1'
    })
    console.log('default portfolio', row1);
    if(row1) {
      if (me.invested_pc !== row1.invested_pc) {
        me.invested_pc = row1.invested_pc;
        me.fireEvent('buyingPower', me.invested_pc, me.portfolio_id);
      }
    }
  }


});

