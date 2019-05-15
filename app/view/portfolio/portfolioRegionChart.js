Ext.define('top.view.portfolio.portfolioRegionChart', {
    extend:'top.view.portfolio.portfolioBaseChart',
    alias:'widget.portfolioregionchart',
    isWindowed:true,

    getWinConfig:function (par) {
        var parentGetWinConfig = top.view.portfolio.portfolioBaseChart.prototype.getWinConfig;
        var obj = parentGetWinConfig.call(this, par);
        obj.title = STRINGS.get('Portfolio Region');
        return obj;
    },

    getSnapshot:function () {
        var cfg = {}
        cfg.portfolio_id = this.portfolio_id;
        cfg.record = this.record;
        cfg.chartType = this.chartType;
        cfg.isDynamic = this.isDynamic;
        Ext.apply(cfg, {config:{type:this.$className}});
        return cfg;
    },

    regionFields: ["region", "subRegion", "country"],



    initComponent:function () {
        var me = this;
        me.currentRegion = -1;
        top.view.portfolio.portfolioBaseChart.numb++;
        var rnd = top.view.portfolio.portfolioBaseChart.numb;
        me.containerName = 'pfRegionCharContainer_' + rnd;
        me.topbarName = 'pfRegionCharTbar_' + rnd;
        me.dataName = STRINGS.get('RegionChart');
        me.widgetName = 'portfolioregionchart';
        me.regionPath=[{name:"All", item:undefined, value:""}];
        me.H = 50;

        me.bbar = {
            itemId: 'pathRegionNavigator',
            items:[
                {
                    text:'',
                    itemId:'pfc_level0',
                    scope:this,
                    maxWidth: 120,
                    handler:this.levelHandler
                },
                {
                    text: ' > ',
                    plain: true,
                    maxWidth: 120,
                    itemId:'pfc_sep0'
                },
                {
                    text:'',
                    scope:this,
                    itemId:'pfc_level1',
                    maxWidth: 120,
                    handler:this.levelHandler
                },
                {
                    text: ' > ',
                    plain: true,
                    maxWidth: 120,
                    itemId:'pfc_sep1'
                },
                {
                    text:'',
                    scope:this,
                    itemId:'pfc_level2',
                    maxWidth: 120,
                    handler:this.levelHandler
                }/*,
                 {
                 text: ' > ',
                 plain: true,
                 itemId:'pfc_sep2'
                 },
                 {
                 text:'',
                 scope:this,
                 itemId:'pfc_level3',
                 handler:this.levelHandler
                 }*/
            ]
        };

        top.view.portfolio.portfolioRegionChart.superclass.initComponent.call(me);

        me.chartParams = {
            tooltip: {
                formatter: function () {
                    return '<b>' + this.point.name + '</b> : ' +  this.point.value + ' (' + this.point.y.toFixed(2) +'%)';
                }
            }
        };
    },



    prepareData:function (data) {
        var me=this,
            sumAll = 0,
            workData, nextPart,
            groupField;


        me.fillPath();
            CONTROLLER.psService.init(function() {
                data = data.filter(function(d){return d.type==1});
                //if (data && data.length > 0 && !data[0].Region){
                Ext.each(data, function(d, i){
                        var countryObj = CONTROLLER.psService.getCountryById(d.country, d.currency);
                        if (countryObj) {
                            d.countryName = countryObj.name;
                            d.region = countryObj.region;
                            d.subRegion = countryObj.sub_region;
                        } else {
                            d.countryName = 'World';
                            d.region = '';
                            d.subRegion = '';
                        }

                });

            });
        //}
        if (me.currentRegionPart>=0) {//0 undefined -> Region, 1->Subregion
            nextPart = me.currentRegionPart+1;
            var filterValue = me.regionFields[me.currentRegionPart];
            groupField = me.regionFields[nextPart]
            workData = _.filter(data, function (obj) {
                return obj[filterValue] == me.currentRegionValue && obj.type == 1;
            });
        } else {
            workData = _.filter(data, function (obj) {
                return obj.type == 1;
            });
            groupField = me.regionFields[0];
            nextPart = 0;
        }

        var groupedData = _.groupBy(workData, function (obj) {
            return  obj[groupField];
        })

        chartData = [];
        var categories = [];
        for (var cur in groupedData) {
            var ar = groupedData[cur];
            var sum = 0;
            for (var j = 0; j < ar.length; j++)sum += Math.abs(parseFloat(ar[j].invested));
            sumAll += sum;
            chartData.push({name:cur, y:sum, value:sum, regionPart: nextPart });
            categories.push(cur);
        }
        for(var j=0; j<chartData.length;j++)
            chartData[j].y= 100*chartData[j].y/sumAll;
        var plotOptions = {
            column:{colorByPoint:true, cursor:'pointer'},
            pie:{ allowPointSelect:true, cursor:'pointer'},
            series:{
                cursor:'pointer',
                point:{
                    events:{
                        click:function () {
                            if (me.currentRegionPart != this.regionPart && this.regionPart <=1){
                                me.currentRegionPart = this.regionPart;
                                me.currentRegionValue = this.name;
                                me.regionPath.push({name:this.name, item:this.regionPart, value:this.name});
                                me.chartData = me.prepareData.call(me,me.data);
                                me.createChart.call(me);
                            }
                        }
                    }
                }
            }};
        return Ext.Promise.resolve({data:chartData, categories:categories, plotOptions:plotOptions})
    },

    fillPath:function(){
        var me= this,
            nav = me.getComponent('pathRegionNavigator');
        for(var j=0;j< me.regionPath.length;j++){
            var c=nav.getComponent('pfc_level'+j);
            c.setText(me.regionPath[j].name);
            c.setVisible(true);
        }
        for(var j=0;j< 2;j++){
            var s=nav.getComponent('pfc_sep'+j);
            s.setVisible(j<me.regionPath.length-1);
        }
        var je =  me.regionPath.length;
        while(je<3){
            var c=nav.getComponent('pfc_level'+je);
            c.setVisible(false);
            je++;
        }
    },

    levelHandler:function(item,e){
        var me =this;
        var ind = parseInt(item.itemId.substr(-1));
// 0 filter- group0 filter 0 group1
        this.regionPath.splice(ind+1, me.regionPath.length -ind-1)
        me.currentRegionPart = me.regionPath[me.regionPath.length-1].item;
        me.currentRegionValue = me.regionPath[me.regionPath.length-1].value;
        me.chartData = me.prepareData.call(me,me.data);
        me.createChart.call(me);

    }


});
