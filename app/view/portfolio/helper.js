Ext.define('top.view.portfolio.helper', {

        perfomance: {
            chartType: 'line',
            H: 30,
            chartParams: {
                xAxis: {
                    type: 'datetime',
                    dateTimeLabelFormats: { // don't display the dummy year
                        month: '%e. %b',
                        year: '%b'
                    },
                    title: {
                        text: 'Date'
                    }
                },
                /*  yAxis: {
                 title: {
                 text: '%'
                 }
                 },*/
                tooltip: {
                    formatter: function () {
                        return (Highcharts.dateFormat('%m-%d-%y', new Date(this.point.x))) + ':' + Highcharts.numberFormat(this.point.y, 2);
                    }
                }
            },

            requestData: function () {
                var me = this,
                    isNotFirst = false,
                    pid = me.actualID(),

                    promises = [],
                    params = {PORTFOLIO_ID: pid, WHAT: '7'};
                me.setLoading(true);
                var currentPortfolio = CONTROLLER.psService.portfolios.find(function (p) {
                    return p.portfolio_id == pid
                })
                var deferred = new Ext.Deferred();
                promises.push(deferred.promise);
                CONTROLLER.getPSService().sendCommand('PORTFOLIO_HISTORY', params, {
                    one: true, decode: true, handler: function (data) {
                        // me.setLoading(false);
                        deferred.resolve(data);
                        //me.hasData = true;
                        //me.data = data;
                        //me.initData(true);
                    }
                });
                me.betaBase =  betaBase = currentPortfolio && currentPortfolio['beta_base'];
                me.portfolioName = currentPortfolio && currentPortfolio['name'];
                var deferredInstrument = new Ext.Deferred();
                promises.push(deferredInstrument.promise);
                if (betaBase) {
                    CONTROLLER.getPSService().sendCommand('INSTRUMENT_HISTORY', {INSTRUMENT: betaBase}, {
                        one: true, decode: true, handler: function (data) {
                            deferredInstrument.resolve(data);
                        }
                    });
                }
                Ext.Deferred.all(promises).then(
                    function (datas) {
                        me.setLoading(false);
                        me.hasData = true;
                        me.data = datas
                        me.initData(true);
                    });

            },


            prepareData: function (datas) {
                var first = null,
                    datai,
                    dataStart,
                    me=this;
                var chartData = datas && datas.map(function (data, i) {
                        datai = [];
                        if (i == 1) {
                            data = data.reverse();
                            first = null
                            var istart = -1,
                                start = data.find(function (r, i) {
                                    istart = i;
                                    return (new Date(r.date)).getTime() > dataStart;
                                })
                            if (istart > 0) {
                                datai = data.slice(istart).map(function (r, j) {
                                    var d = new Date(r.date);
                                    if (!first && ( v = parseInt(r.adj_close))) {
                                        first = 100 / v;
                                    }
                                    return [d.getTime(), first ? parseInt(r.adj_close) * first : 0];
                                })
                            }
                        } else {
                            datai = (data && data.map(function (r, i) {
                                    var d = new Date(r.date);
                                    if (!first && ( v = parseInt(data[i].market_value))) {
                                        first = 100 / v;
                                        dataStart = d.getTime();
                                    }
                                    return [d.getTime(), first ? parseInt(r.market_value) * first : 0];
                                })) || [];
                        }
                        return datai
                    }) || [];
                return Ext.Promise.resolve({data: chartData, dataName:[me.portfolioName, me.betaBase]})
            }
        },


        currencyExposure: {
            chartType: 'column',
            H: 30,
            prepareData: function (data) {

                var sumAll = 0;
                var groupedData = _.filter(data, function (obj) {
                    return obj.type == 10;
                })
                chartData = [];
                var categories = [];
                for (var j = 0; j < groupedData.length; j++) {
                    var c = groupedData[j],
                        v = parseFloat(c.invested);
                    categories.push(c.currency);
                    sumAll += Math.abs(v);
                    chartData.push({name: c.currency, y: v, value: v});
                }
                for (var j = 0; j < chartData.length; j++) {
                    var v = chartData[j].y;
                    //if (this.chartType == 'pie'){
                    v = Math.abs(v);
                    //}
                    chartData[j].y = v * 100 / sumAll;
                }
                return Ext.Promise.resolve({data: chartData, categories: categories})
            },
            chartParams: {
                tooltip: {
                    formatter: function () {
                        return '<b>' + this.point.name + '</b> : ' + this.point.value + ' (' + this.point.y.toFixed(2) + '%)';
                    }
                }
            }
        },

        currencyExposureLargestHoldings: {
            chartType: 'column',
            H: 30,
            chartParams: {
                tooltip: {
                    formatter: function () {
                        return '<b>' + this.point.name + ' ' + this.point.contract + '</b> : ' + this.point.value + ' (' + this.point.y.toFixed(2) + '%)';
                    }
                }
            },


            prepareData: function (data) {
                data = data.filter(function (d) {
                    return d.type == 1
                });
                var sumAll = 0;
                console.log("$ prepareData ", data);
                var groupedData = _.groupBy(data, function (obj) {
                    return obj.underlying;//UnderlyingID;
                })
                chartData = [];
                for (var cur in groupedData) {
                    var ar = groupedData[cur];
                    var sum = 0;
                    for (var j = 0; j < ar.length; j++)sum += Math.abs(parseFloat(ar[j].invested));
                    sumAll += sum;
                    chartData.push({name: cur, y: sum, value: sum, contract: ar[0].contract});
                }
                var chartDataSorted = _.sortBy(chartData, function (o) {
                    return -Math.abs(o.y)
                });
                if (chartDataSorted.length > 10)
                    chartDataSorted.splice(10);
                var categories = [];
                for (var j = 0; j < chartDataSorted.length; j++) {
                    chartDataSorted[j].y = chartDataSorted[j].y * 100 / sumAll;
                    categories.push(chartDataSorted[j].name);
                }
                return Ext.Promise.resolve({data: chartDataSorted, categories: categories})
            }

        },


        applyRegion: function () {
            return {
                chartType: 'column',
                regionPath: [{name: "All", item: undefined, value: ""}],
                regionFields: ["region", "subRegion", "country"],
                H: 60,
                currentRegion: -1,
                chartParams: {
                    tooltip: {
                        formatter: function () {
                            return '<b>' + this.point.name + '</b> : ' + this.point.value + ' (' + this.point.y.toFixed(2) + '%)';
                        }
                    }
                },
                prepareData: function (data) {
                    var me = this,
                        sumAll = 0,
                        workData, nextPart,
                        groupField;
                    me.fillPath();
                    CONTROLLER.psService.init(function () {
                        data = data.filter(function (d) {
                            return d.type == 1
                        });
                        //if (data && data.length > 0 && !data[0].Region){
                        Ext.each(data, function (d, i) {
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
                    if (me.currentRegionPart >= 0) {//0 undefined -> Region, 1->Subregion
                        nextPart = me.currentRegionPart + 1;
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
                        return obj[groupField];
                    })

                    chartData = [];
                    var categories = [];
                    for (var cur in groupedData) {
                        var ar = groupedData[cur];
                        var sum = 0;
                        for (var j = 0; j < ar.length; j++)sum += Math.abs(parseFloat(ar[j].invested));
                        sumAll += sum;
                        chartData.push({name: cur, y: sum, value: sum, regionPart: nextPart});
                        categories.push(cur);
                    }
                    for (var j = 0; j < chartData.length; j++)
                        chartData[j].y = 100 * chartData[j].y / sumAll;
                    var plotOptions = {
                        column: {colorByPoint: true, cursor: 'pointer'},
                        pie: {allowPointSelect: true, cursor: 'pointer'},
                        series: {
                            cursor: 'pointer',
                            point: {
                                events: {
                                    click: function () {
                                        if (me.currentRegionPart != this.regionPart && this.regionPart <= 1) {
                                            me.currentRegionPart = this.regionPart;
                                            me.currentRegionValue = this.name;
                                            me.regionPath.push({
                                                name: this.name,
                                                item: this.regionPart,
                                                value: this.name
                                            });
                                            me.chartData = me.prepareData.call(me, me.data);
                                            me.createChart.call(me);
                                        }
                                    }
                                }
                            }
                        }
                    };
                    return Ext.Promise.resolve({data: chartData, categories: categories, plotOptions: plotOptions})
                },

                fillPath: function () {
                    var me = this,
                        nav = me.getComponent('pathRegionNavigator');
                    if (nav) {
                        for (var j = 0; j < me.regionPath.length; j++) {
                            var c = nav.getComponent('pfc_level' + j);
                            c.setText(me.regionPath[j].name);
                            c.setVisible(true);
                        }
                        for (var j = 0; j < 2; j++) {
                            var s = nav.getComponent('pfc_sep' + j);
                            s.setVisible(j < me.regionPath.length - 1);
                        }
                        var je = me.regionPath.length;
                        while (je < 3) {
                            var c = nav.getComponent('pfc_level' + je);
                            c.setVisible(false);
                            je++;
                        }
                    }
                },

                levelHandler: function (item, e) {
                    var me = this;
                    var ind = parseInt(item.itemId.substr(-1));
// 0 filter- group0 filter 0 group1
                    this.regionPath.splice(ind + 1, me.regionPath.length - ind - 1)
                    me.currentRegionPart = me.regionPath[me.regionPath.length - 1].item;
                    me.currentRegionValue = me.regionPath[me.regionPath.length - 1].value;
                    me.prepareData.call(me, me.data).then(function (data) {
                        me.chartData = data;
                        me.createChart.call(me);
                    });


                },
                bbarObj: {
                    itemId: 'pathRegionNavigator',
                    dock: 'bottom',
                    xtype: 'toolbar',
                    items: [
                        {
                            text: '',
                            itemId: 'pfc_level0',
                            scope: this,
                            handler: this.levelHandler
                        },
                        {
                            text: ' > ',
                            plain: true,
                            itemId: 'pfc_sep0'
                        },
                        {
                            text: '',
                            scope: this,
                            itemId: 'pfc_level1',
                            handler: this.levelHandler
                        },
                        {
                            text: ' > ',
                            plain: true,
                            itemId: 'pfc_sep1'
                        },
                        {
                            text: '',
                            scope: this,
                            itemId: 'pfc_level2',
                            handler: this.levelHandler
                        }


                    ]
                }

            }
        },

///////////////////////////////////////////////
        applySector: function () {
            return {
                chartType: 'column',
                currentSector: -1,
                sectorPath: [{name: "All", sector: ""}],
                H: 60,
                dictionarySector: {},
                dictionaryIndustry: {},
                dicId: 0,
                bbarObj: {
                    itemId: 'pathNavigator',
                    dock: 'bottom',
                    xtype: 'toolbar',

                    items: [
                        {
                            text: '',
                            itemId: 'pfc_level0',
                            scope: this,
                            maxWidth: 100,
                            handler: this.levelHandler

                        },
                        {
                            text: ' > ',
                            plain: true,
                            disabled: true,
                            itemId: 'pfc_sep0'
                        },
                        {
                            text: '',
                            scope: this,
                            itemId: 'pfc_level1',
                            maxWidth: 130,
                            handler: this.levelHandler
                        },
                        {
                            text: ' > ',
                            plain: true,
                            disabled: true,
                            itemId: 'pfc_sep1'
                        },
                        {
                            text: '',
                            scope: this,
                            itemId: 'pfc_level2',
                            maxWidth: 130,
                            handler: this.levelHandler
                        },
                        {
                            text: ' > ',
                            plain: true,
                            disabled: true,
                            itemId: 'pfc_sep2'
                        },
                        {
                            text: '',
                            scope: this,
                            maxWidth: 80,
                            itemId: 'pfc_level3',
                            handler: this.levelHandler
                        }
                    ]
                },

                chartParams: {
                    tooltip: {
                        formatter: function () {
                            return '<b>' + this.point.name + '</b> : ' + this.point.value + ' (' + this.point.y.toFixed(2) + '%)';
                        }
                    }
                },


                prepareData: function (data) {
                    var me = this,
                        workData
                    levelLen = 0;
                    if (!me.iexCompanyService) {
                        me.iexCompanyService = Ext.create('top.service.IEXCompanyService');

                    }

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
                            return !!f.underlying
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
                                    console.log(i + ' :' + datas[i].sector + '  ' + datas[i].industry + ' ' + w.sector)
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

                groupData: function (workData, levelLen) {
                    var sumAll = 0;
                    me = this;
                    var groupedData = _.groupBy(workData, function (obj) {
                        return obj.sector.substring(0, levelLen);//UnderlyingID;
                    })

                    function findName(obj, val) {
                        var keys = Object.keys(obj)
                        keys.some(function (k) {
                            var yes = obj[k] === val;
                            if (yes) {
                                trg = k;
                            }
                            return yes;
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
                        var realSectorId = cur.substring(0, levelLen);
                        //var sec = CONTROLLER.getPSService().getSectorById(realSectorId);
                        var realName = levelLen == 2 ? findName(me.dictionarySector, realSectorId) :
                            findName(me.dictionaryIndustry, realSectorId.slice(-2))
                        chartData.push({name: realName, y: sum, value: sum, sector: realSectorId});
                        categories.push(realName);
                    }
                    for (var j = 0; j < chartData.length; j++)
                        chartData[j].y = 100 * chartData[j].y / sumAll;
                    var plotOptions = {
                        column: {colorByPoint: true, cursor: 'pointer'},
                        pie: {allowPointSelect: true, cursor: 'pointer'},
                        series: {
                            cursor: 'pointer',
                            point: {
                                events: {
                                    click: function () {
                                        if (me.currentSector != this.sector) {
                                            me.currentSector = this.sector;
                                            me.sectorPath.push({name: this.name, sector: this.sector});
                                            me.prepareData.call(me, me.data).then(function (data) {
                                                me.chartData = data
                                                me.createChart.call(me);
                                            })
                                        }
                                    }
                                }
                            }
                        }
                    };
                    return {data: chartData, categories: categories, plotOptions: plotOptions}
                },

                fillPath: function () {
                    var me = this,
                        nav = me.getComponent('pathNavigator');
                    if (nav) {
                        if (me.sectorPath.length <= 4) {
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
                    }
                },

                levelHandler: function (item, e) {
                    var me = this;
                    var ind = parseInt(item.itemId.substr(-1));

                    this.sectorPath.splice(ind + 1, me.sectorPath.length - ind - 1)
                    me.currentSector = me.sectorPath[me.sectorPath.length - 1].sector;
                    me.chartData = me.prepareData.call(me, me.data).then(function (data) {
                        me.data = data;
                        me.createChart.call(me);
                    });
                }
            }
        }

        ,

        clearRegion: function () {
            return ['pathRegionNavigator'];
        }

    }
)