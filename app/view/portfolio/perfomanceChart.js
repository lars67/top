Ext.define('top.view.portfolio.perfomanceChart', {
    extend:'top.view.portfolio.portfolioBaseChart',
    alias: 'widget.portfolioperfomance',
    isWindowed:true,

    getWinConfig: function (par) {
        var parentGetWinConfig = top.view.portfolio.portfolioBaseChart.prototype.getWinConfig;
        var obj = parentGetWinConfig.call(this, par);
        obj.title = 'Portfolio Perfomance';
        return obj;
    },

    getSnapshot: function () {
        var cfg = {
            portfolio_id: this.portfolio_id,
            record: this.record,
            chartType: this.chartType,
            isDynamic: this.isDynamic
        }
        Ext.apply(cfg, {config: {type: this.$className}});
        return cfg;
    },


    initComponent: function () {
        var me = this;
        top.view.portfolio.portfolioBaseChart.numb++;
        var rnd = top.view.portfolio.portfolioBaseChart.numb;
        me.containerName = 'pfPerfomanceContainer_' + rnd;
        me.topbarName = 'pfPerfomanceTbar_' + rnd;
        me.dataName = STRINGS.get('perfomance');
        me.widgetName = 'portfolioperfomance';
        me.chartType = 'line';
        var helper = Ext.create('top.view.portfolio.helper', {});
        Ext.apply(me, helper.perfomance);
        top.view.portfolio.perfomanceChart.superclass.initComponent.call(this);
        /*me.chartParams = {
            tooltip: {
                formatter: function () {
                    return '<b>' + this.point.name + '</b> : ' + this.point.value + ' (' + this.point.y.toFixed(2) + '%)';
                }
            }
        };*/
    },




});
