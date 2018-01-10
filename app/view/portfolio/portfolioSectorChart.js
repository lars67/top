Ext.define('top.view.portfolio.portfolioSectorChart', {
    extend:'top.view.portfolio.portfolioBaseChart',
    alias:'widget.portfoliosectorchart',



    getWinConfig:function (par) {
        var parentGetWinConfig = top.view.portfolio.portfolioBaseChart.prototype.getWinConfig;
        var obj = parentGetWinConfig.call(this, par);
        obj.title = 'Portfolio Sector';
        return obj;
    },

    getSnapshot:function () {
        var cfg = {};
        cfg.portfolio_id = this.portfolio_id;
        cfg.record = this.record;
        cfg.chartType = this.chartType;
        cfg.isDynamic = this.isDynamic;
        Ext.apply(cfg, {config:{type:this.$className}});
        return  cfg;
    },



    initComponent:function () {
        var me = this;
        me.currentSector = -1;
        me.iexCompanyService = CONTROLLER.getIEXCompanyService();
        top.view.portfolio.portfolioBaseChart.numb++;
        var rnd = top.view.portfolio.portfolioBaseChart.numb;
        me.containerName = 'pfSectorCharContainer_' + rnd;
        me.topbarName = 'pfSectorCharTbar_' + rnd;
        me.dataName = STRINGS.get('sectorChart');
        me.widgetName = 'portfoliosectorchart';
        me.sectorPath=[{name:"All", sector:""}];
        me.H = 50;
        me.dictionarySector ={};
        me.dictionaryIndustry ={};
        me.dicId =0;

        me.bbar = {
            itemId: 'pathNavigator',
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
                    disabled:true,
                    itemId:'pfc_sep0'
                },
                {
                    text:'',
                    scope:this,
                    itemId:'pfc_level1',
                    maxWidth: 130,
                    handler:this.levelHandler
                },
                {
                    text: ' > ',
                    plain: true,
                    disabled:true,
                    visible:false,
                    itemId:'pfc_sep1'
                },
                {
                    text:'',
                    scope:this,
                    itemId:'pfc_level2',
                    maxWidth: 130,
                    visible:false,
                    handler:this.levelHandler
                },
                {
                    text: ' > ',
                    plain: true,
                    disabled:true,
                    visible:false,
                    itemId:'pfc_sep2'
                },
                {
                    text:'',
                    scope:this,
                    maxWidth: 80,
                    itemId:'pfc_level3',
                    visible:false,
                    handler:this.levelHandler
                }
            ]
        };

        top.view.portfolio.portfolioSectorChart.superclass.initComponent.call(me);

        me.chartParams = {
            tooltip: {
                formatter: function () {
                    return '<b>' + this.point.name + '</b> : ' +  this.point.value + ' (' + this.point.y.toFixed(2) +'%)';
                }
            }
        };
    },



    prepareData:function (data) {
        var me = this,
            workData
        levelLen = 0;
        me.fillPath();

        var deferred = new Ext.Deferred();

        if (parseInt(me.currentSector) >= 0) {

            var sectorParent = me.currentSector;
            workData = _.filter(data, function (obj) {
                var si = obj.sector;
                return si && (si.indexOf(sectorParent) >= 0);
            });
            levelLen = me.currentSector.length + 2;
            deferred.resolve(me.groupData(workData, levelLen));
        } else {
            //Iex
            workData = data.filter(function (f) {
                return !!f.underlying && f.type==1
            })
            const reqs = workData.map(function (d) {
                return me.iexCompanyService.get(d.underlying)
            })
            Ext.Deferred.all(reqs).then(
                function (datas) {
                    workData.forEach(function (w, i) {

                        if (!me.dictionaryIndustry[datas[i].industry]) {
                            me.dictionaryIndustry[datas[i].industry] = String("0" + me.dicId++).slice(-2)
                        }
                        if (!me.dictionarySector[datas[i].sector]) {
                            me.dictionarySector[datas[i].sector] = String("0" + me.dicId++).slice(-2)
                        }
                        w.sector = me.dictionarySector[datas[i].sector] + me.dictionaryIndustry[datas[i].industry];
                            console.log(i+' :'+datas[i].sector+'  '+ datas[i].industry+ ' '+w.sector)
                    })
                    console.log(workData)
                    workData = _.filter(data, function (obj) {
                        return !!obj.sector;
                    });
                    levelLen = 2;
                    deferred.resolve(me.groupData(workData, levelLen));

                },
                function (err) {
                    console.log('ERRRRRRRRR' + err)
                    deferred.resolve([])
                });


        }
        return deferred.promise
    },

    groupData: function(workData, levelLen){
        var  sumAll = 0;
        me= this;
        var groupedData = _.groupBy(workData, function (obj) {
            return  obj.sector.substring(0,levelLen);//UnderlyingID;
        })
        function findName(obj, val) {
            var keys= Object.keys(obj)
            keys.some(function(k){
                var yes = obj[k] === val;
                if(yes){
                    trg = k;
                }
              return  yes;
            })
            return trg;
        }
        chartData = [];
        var categories = [];
        for (var cur in groupedData) {
            var ar = groupedData[cur];
            var sum = 0;
            for (var j = 0; j < ar.length; j++)sum += Math.abs(parseFloat(ar[j].invested));
            sumAll += sum;
            var realSectorId= cur.substring(0,levelLen);
            //var sec = CONTROLLER.getPSService().getSectorById(realSectorId);
            var realName = levelLen == 2 ? findName(me.dictionarySector,realSectorId) :
                    findName(me.dictionaryIndustry, realSectorId.slice(-2))
            chartData.push({name:realName, y:sum, value:sum, sector:realSectorId});
            categories.push(realName);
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
                            if (me.currentSector != this.sector){
                                me.currentSector = this.sector;
                                me.sectorPath.push({name:this.name, sector:this.sector});
                                me.prepareData.call(me,me.data).then(function(data){
                                    me.chartData = data
                                    me.createChart.call(me);
                                })
                            }
                        }
                    }
                }
            }};
        return {data:chartData, categories:categories, plotOptions:plotOptions}
    },

    fillPath:function(){
        var me= this,
            nav = me.getComponent('pathNavigator');
        if (me.sectorPath.length <= 4 ) {
            for (var j = 0; j < me.sectorPath.length; j++) {
                var c = nav.getComponent('pfc_level' + j);
                c.setText(me.sectorPath[j].name);
                c.setTooltip(me.sectorPath[j].name);
                c.setVisible(true);
                // if(j== me.sectorPath.length-1) c.s
            }
            for (var j = 0; j < 3; j++) {
                var s = nav.getComponent('pfc_sep' + j);
                s.setVisible(j < me.sectorPath.length - 1);
            }
            var je = me.sectorPath.length;
            while (je < 4) {
                var c = nav.getComponent('pfc_level' + je);
                c.setVisible(false);
                je++;
            }
        }
    },

    levelHandler:function(item,e){
        var me =this;
        var ind = parseInt(item.itemId.substr(-1));

        this.sectorPath.splice(ind+1, me.sectorPath.length -ind-1)
        me.currentSector = me.sectorPath[me.sectorPath.length-1].sector;
        me.prepareData.call(me,me.data).then(function(data){
            me.chartData = data;
            me.createChart.call(me);
        });

    }


});