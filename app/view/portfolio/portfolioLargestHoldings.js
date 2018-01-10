Ext.define('top.view.portfolio.portfolioLargestHoldings', {
    extend:'top.view.portfolio.portfolioBaseChart',
    alias:'widget.portfoliolargestholdings',

    getWinConfig:function (par) {
        var parentGetWinConfig = top.view.portfolio.portfolioBaseChart.prototype.getWinConfig;
        var obj =  parentGetWinConfig.call(this,par);
        obj.title= STRINGS.get('largestHoldings');
        return obj;
    },

    getSnapshot:function () {
        var cfg ={};
        portfolio_id : this.portfolio_id,
        cfg.record = this.record;
        cfg.chartType = this.chartType;
        cfg.isDynamic = this.isDynamic;
        Ext.apply(cfg, {config:{type:this.$className}});
        return cfg;
    },

    initComponent:function () {
        var me = this;
        top.view.portfolio.portfolioBaseChart.numb++;
        var rnd = top.view.portfolio.portfolioBaseChart.numb;
        me.containerName = 'pfLargestHoldingsContainer_'+rnd;
        me.topbarName = 'pfLargestHoldingsTbar_'+rnd;
        me.dataName = STRINGS.get('largestHoldings');
        me.widgetName = 'portfoliolargestholdings';
        top.view.portfolio.portfolioLargestHoldings.superclass.initComponent.call(this);

        me.chartParams = {
            tooltip: {
                formatter: function () {
                    return '<b>' + this.point.name+' ' +this.point.contract + '</b> : ' +  this.point.value + ' (' + this.point.y.toFixed(2) +'%)';
                }
            }
        };
    },


    prepareData:function(data){
        data = data.filter(function(d){return d.type==1});
        var sumAll =0;
        console.log("$ prepareData ",data);
        var groupedData =_.groupBy(data, function(obj){
            return  obj.underlying;//UnderlyingID;
        })
        chartData =[];
        for(var cur in groupedData){
            var ar = groupedData[cur];
            var sum =0;
            for(var j=0; j<ar.length;j++ )sum+=Math.abs(parseFloat(ar[j].invested));
            sumAll+=sum;
            chartData.push({name:cur, y:sum, value: sum, contract:ar[0].contract});
        }
        var chartDataSorted =  _.sortBy(chartData, function(o){return - Math.abs(o.y)});
        if (chartDataSorted.length>10)
            chartDataSorted.splice(10);
        var categories = [];
        for(var j=0; j < chartDataSorted.length; j++){
            chartDataSorted[j].y = chartDataSorted[j].y*100/sumAll;
            categories.push(chartDataSorted[j].name);
        }
        return Ext.Promise.resolve({data:chartDataSorted, categories:categories})
    }
});
