Ext.define('top.view.portfolio.portfolioCurrencyExposure', {
    extend:'top.view.portfolio.portfolioBaseChart',
    alias:'widget.portfoliocurrencyexposure',
    isWindowed:true,

    getWinConfig:function (par) {
        var parentGetWinConfig = top.view.portfolio.portfolioBaseChart.prototype.getWinConfig;
        var obj =  parentGetWinConfig.call(this,par);
        obj.title='Portfolio Currency Exposure';
        return obj;
    },

    getSnapshot:function () {
        var cfg = {
            portfolio_id : this.portfolio_id,
            record : this.record,
            chartType :this.chartType,
            isDynamic : this.isDynamic
        }
        Ext.apply(cfg, {config:{type:this.$className}});
        return  cfg;
    },


    initComponent:function () {
        var me = this;
        top.view.portfolio.portfolioBaseChart.numb++;
        var rnd = top.view.portfolio.portfolioBaseChart.numb;
        me.containerName = 'pfCurrencyExposureContainer_'+rnd;
        me.topbarName = 'pfCurrencyExposureTbar_'+rnd;
        me.dataName = STRINGS.get('currencyExposure');
        me.widgetName = 'portfoliocurrencyexposure';

        top.view.portfolio.portfolioCurrencyExposure.superclass.initComponent.call(this);

        me.chartParams = {
            tooltip: {
                formatter: function () {
                    return '<b>' + this.point.name + '</b> : ' +  this.point.value + ' (' + this.point.y.toFixed(2) +'%)';
                }
            }
        };
    },



    prepareData:function(data){
        var sumAll =0;
        var groupedData =_.filter(data, function(obj){
            return  obj.type==10;
        })
        chartData =[];
        var categories = [];
        for(var j=0; j<groupedData.length;j++ ){
            var c = groupedData[j],
                v = parseFloat(c.invested);
            categories.push(c.currency);
            sumAll+= Math.abs(v);
            chartData.push({name:c.currency, y:v, value:v});
        }
        for(var j=0; j < chartData.length; j++){
            var v = chartData[j].y;
            //if (this.chartType == 'pie'){
                v = Math.abs(v);
            //}
            chartData[j].y = v*100/sumAll;
        }
        return Ext.Promise.resolve({data:chartData, categories:categories})
    }


});
