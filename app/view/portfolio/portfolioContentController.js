Ext.define('top.view.portfolio.portfolioContentController', {
    extend: 'Ext.app.ViewController',
    requires: ['top.service.DataSubscriber', 'Ext.grid.column.Check'],
    alias: 'controller.portfoliocontent',
    closing: false,
    gridData: [],
    changes: {},
    sectorsInfo:{},
    fields: 'position_id type contract currency underlying sector country position contracts invested invested_pc theo_price delta gamma vega speed charm color rho theta marketPrice marketValue marketValue_pc result result_pc basePrice sectorName industryName close adjDelta adjGamma todayResult todayResult_pc'.split(" "),
    floatFields: "invested fee invested_pc fee_pc marketPrice marketValue marketValue_pc result result_pc theo_price delta gamma vega speed charm theta basePrice close adjDelta adjGamma color rho todayResult todayResult_pc".split(" "),
    notSumarizedFields: "fee fee_pc marketPrice basePrice close".split(" "),
    intFields: "position_id type sector country position contracts sectorId industryId".split(" "),
    defaultColumns: 'contract currency position invested invested_pc todayResult close marketPrice marketValue marketValue_pc basePrice'.split(' '),
    defaultColumnsProp: {
        region: {type: 'String'},
        subRegion: {type: 'String'},
        sectorName: {type: 'String'},
        industryName: {type: 'String'},
        countryName: {type: 'String'},
        underlying: {type: 'String'},
        contract: {type: 'String', locked: false, align: 'right'}

    },
    actualPositions :[],
    init: function () {
        var me = this;
        me.iexCompanyService = CONTROLLER.getIEXCompanyService();
        me.dictionarySector ={};
        me.dictionaryIndustry ={};
        me.dicId =0;

        var viewModel = this.getViewModel();
        viewModel.set('portfolioCharts', STRINGS.get('portfolioCharts'));
        viewModel.set('sectorChart', STRINGS.get('sectorChart'));
        viewModel.set('currencyExposure', STRINGS.get('currencyExposure'));
        viewModel.set('largestHoldings', STRINGS.get('largestHoldings'));
        viewModel.set('assetType', STRINGS.get('assetType'));
        viewModel.set('portfolioRegion', STRINGS.get('portfolioRegion'));
        viewModel.set('slave', STRINGS.get('slave'));
        viewModel.set('master', STRINGS.get('master'));
        viewModel.set('settings', STRINGS.get('settings'));

         me.gridData = [];
        me.changes = {};
        if(!me.view.isWindowed) {
            me.lookupReference('tbar').setHidden(true);
            CONTROLLER.getPSService().init(function () {
                me.startWindow();
            });
        }
    },


    getSnapshot: function () {
        var columns = top.tools.Util.prepareGridColumns(this.columns || this.view.columnManager.getColumns());
        WINDOWSMNG.saveInLocalStorageColumns(this.view.$className, columns);
        return this.view.getSnapshot(
            {
                columns: columns,
                isDynamic: this.view.isDynamic,
                isDynamicMaster: this.view.isDynamicMaster,
                record: this.view.record
            });
    },

    onShowWin: function () {
        var me = this;
        CONTROLLER.getPSService().init(function () {
            if (this.view){
                me.startWindow();
            }
        });
    },
    startWindow: function() {
        var me = this, //this - not controller
            w = this.view.up('window'),
            contr = me;
        contr.lookupReference('dynamicButton').setPressed(!!me.view.isDynamic);
        contr.lookupReference('dynamicMaster').setPressed(!!me.view.isDynamicMaster);
        if (me.view.record) {
            me.portfolio_id = me.view.record.portfolio_id;
        } else if (me.view.portfolio_id) {
            me.portfolio_id = me.view.portfolio_id;
        }
        if (!me.portfolio_id) {
            me.portfolio_id = SETTINGS.portfolio.defaultPortfolio;
        }
        if (me.view.manager && me.view.manager.gridData) {
            contr.lookupReference('portfolios').store.loadData(me.view.manager.gridData);
        } else {
            CONTROLLER.getPSService().sendCommand('PORTFOLIOS', {}, {
                one: true, decode: true, handler: function (data) {
                    if (!contr.closing) {
                        contr.lookupReference('portfolios').store.loadData(data);
                        contr.lookupReference('portfolios').setValue(me.portfolio_id);

                    }
                }
            });
        }
        if(me.view.isWindowed) {
            w.on('viewready', function () {
                w.setIconCls('portfolio-position');

            })
            contr.setTitle();
        }


        if (me.portfolio_id) {
                me.view.setLoading(true);
                contr.prepareData.call(contr);
                if( me.view.isWindowed){
                    contr.lookupReference('portfolios').setValue(me.portfolio_id);
                }
        }

         WINDOWSMNG.on('portfolioGridChanged', contr.portfolioGridChanged, contr);
         WINDOWSMNG.on('portfolioGridSubscriptionPricesChanged', contr.portfolioGridSubscriptionPricesChanged, contr);
         WINDOWSMNG.on('portfolios_row_change', contr.portfoliosRowChanged, contr);
      //   contr.checkChanges.call(contr);

    },


    onCloseWin: function () {
        var me = this;
        me.closing = true;

        if (me.orderService) {
          me.orderService = null;
        }
        if (me.updateGridTimer) {
            clearTimeout(me.updateGridTimer);
        }
         WINDOWSMNG.un('portfolioGridChanged', me.portfolioGridChanged, me);
         WINDOWSMNG.un('portfolioGridSubscriptionPricesChanged', me.portfolioGridSubscriptionPricesChanged, me);
         WINDOWSMNG.un('portfolios_row_change', me.portfoliosRowChanged, me);
        if (me.dsPortfolios) {
            me.dsPortfolios.remove(me.dsPortfoliosConfig);
            me.dsPortfolios = null;
        }
    },

    portfolioGridChanged: function () {
        var me = this;
        DB.getParam("portfolio").then( function (doc) {
            if (doc){
                Ext.merge(me.viewparams, doc.value);
                me.buildGrid();
            }
        });
    },

    portfolioGridSubscriptionPricesChanged: function () {
        var me = this;
        Ext.MessageBox.confirm('Portfolio content subscription settings are changed',
            'Are you sure you want to implement it to current subsription',
            function(rez, btn) {
                if (rez === 'yes'){

            DB.getParam("portfolio").then( function (doc) {
                if (doc){
                    Ext.merge(me.viewparams, doc.value);
                    me.prepareData();
                }
            });
       }

    }, me )},



    prepareData: function () {
      var me = this,
         isNotFirst = false;
     // if (me.dsPortfoliosConfig && me.dsPortfoliosConfig.loadParams.PORTFOLIO_ID == this.portfolio_id ) {
     //       console.log('Already subscribed')
    //        return;
     // }

      var params = {PORTFOLIO_ID: me.portfolio_id, WHAT: 'ALL', REQUEST_TYPE: 0, TIMEOUT:10,
                MARKET_PRICE: SETTINGS.portfolio.marketPrice, BASE_PRICE: SETTINGS.portfolio.basePrice  },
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
                        me.view.setLoading(false);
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
            console.log('-->call me.dsPortfolios');
        } else {
            me.dsPortfolios.remove(me.dsPortfoliosConfig);
            me.gridData = [];
            me.changes = {};
            me.sectorsInfo={};
            me.dsPortfoliosConfig.loadParams = params;
            me.dsPortfoliosConfig.subscribeParams = subParams;
            me.view.setLoading(true);
            me.view.store.loadData([]);
        }
        me.dsPortfolios.subscribe(me.dsPortfoliosConfig, {});
    },

    getArrowCss: function (delta, ani) {
        if (delta == 0)
            return 'symbolgrid-blank';
        else if (delta < 0)
            return 'symbolgrid-down' + ( ani ? ' market-grid-cell-down' : '');
        else
            return 'symbolgrid-up' + (ani ? ' market-grid-cell-up' : '');
    },

    setStyleOnChange: function (metaData, delta, record) {
        var me = this,
            del = record.data.hasOwnProperty(delta) ? (record.data[delta] || 0 ) : 0;
        metaData.innerCls = me.getArrowCss(del, record.data["_" + delta]);
        record.data["_" + delta] = false;
    },

    prepareGrid:  function () {
        var me = this,
            grid = me.getView(),
            cssHeader = ' x-column-header rl-position-relative';
        //dataHolder = Radarlite.app.getController("Main").dataHolder;
        console.log('prepareGrid ' + me.fields.length + ' ' + me.defaultColumns.length);
        //grid.columns = [];
        for (var j = me.defaultColumns.length - 1; j >= 0; j--) {
            var i = me.fields.indexOf(me.defaultColumns[j]);
            if (i >= 0) {
                me.fields.splice(i, 1);
                me.fields.unshift(me.defaultColumns[j]);
            }
        }
        console.log('prepareGrid.');
        me.sumarizedFields = [];
        var tempColumns = [];
        for (var j = 0; j < me.fields.length; j++) {
            console.log('prepareGrid.' + j);
            var fld = me.fields[j];
            var t = me.floatFields.indexOf(fld) >= 0 ? 'float' : me.intFields.indexOf(fld) >= 0 ? 'int' : 'string';
            var col = {
                text: top.tools.Util.getColumnText(fld, 'portfolioColumns'),
                dataIndex: fld,
                hidden: me.defaultColumns.indexOf(fld) < 0,
                sortable: false,
                type: t
            }
            if(!me.view.isWindowed){
                col.flex = 1;
            }
            if (Ext.isObject(me.defaultColumnsProp[fld]))
                Ext.apply(col, me.defaultColumnsProp[fld]);

            if (t == 'float' || t == 'int') {
                col.align = 'right';
            }
            if (t == 'float') {
                if (me.notSumarizedFields.indexOf(fld) < 0) {
                    col.summaryType = 'sum';
                    me.sumarizedFields.push(fld);
                }
//                    return Ext.util.Format.number(val, '0,0.0000');
                col.renderer = function (value, metaData, record, row, col, store, view) {
                    var di = view.ownerCt.columns[col].dataIndex;//me.fields[col]
                    if (record.data.asText) {
                        metaData.tdCls = metaData.tdCls + record.data.css ? record.data.css :  cssHeader;
                        return value;
                    } else {
                        var isSumarized = me.sumarizedFields.indexOf(di) >= 0,
                            deltaName = 'delta_' + di;
                        if (record.data.css && record.data.css.length > 0) {
                            metaData.tdAttr = 'id="' + record.data.css + '_' + di + '"'; //record.data.css =groupName_groupItemName_field
                            me.setStyleOnChange(metaData, deltaName, record);
                            return (isSumarized ? Ext.util.Format.number(value, me.viewparams.floatFormat) : "");
                        } else {
                            var p = me.makeCSSStyleOrdinarCell(value, me);//return {tdCls:, bkg fontWeight:}
                            metaData.tdCls = p.tdCls;
                            metaData.style = "background-color:" + p.bkg + ';font-weight:' + p.fontWeight + ';';
                            me.setStyleOnChange(metaData, deltaName, record);
                            return Ext.util.Format.number(value, me.viewparams.floatFormat);
                        }
                    }
                };
            }
            /* else {
             col.renderer = function (val, meta, rec) {
             if (rec.data.asText){
             meta.tdCls = 'x-column-header';
             }
             return val;
             };
             }*/
            tempColumns.push(col);//grid.columns.push(col);
            if (me.fields[j] == "contract") {
                col.renderer = function contractRenderer(val, meta, rec) {
                    if (rec.data.asText && rec.data.type != 10) {
                        meta.tdCls = meta.tdCls + cssHeader;
                    }
                    return val;
                };
                /*} else if(me.fields[j] == "Type"){
                 col.renderer = function typeRenderer(val, meta, rec) {
                 var ind = parseInt(val)-1;
                 return ind >= 0 ? me.typePortfolios[ind] : '';
                 };*/
            } else if (me.fields[j] == "currency") {
                col.renderer = function currencyRenderer(val, meta, rec) {
                    if (rec.data.asText ) {
                        meta.tdCls = meta.tdCls + (rec.data.type != 10 ? cssHeader : '');
                        return val;
                    }
                    return (rec.data.css && rec.data.css.length > 0) ? '' : Ext.String.format('<span style="background:url(Images/Flags/16x16/{1}.png) left center no-repeat;padding-left: 18px;color:black">{0}</span>', val,
                            rec.data.countryName.replace(" ", "-"));

                }
            }
        }
        grid.columns = me.columnsList = top.tools.Util.setGridColumnsOrder(me.view.columns, tempColumns, WINDOWSMNG.getColumnsByClass(this.view.$className));

        me.todaySumIndexes = [me.sumarizedFields.indexOf('todayResult'), me.sumarizedFields.indexOf('todayResult_pc')];


        console.log('prepareGrid...');

        grid.store = {
            data: me.gridData,
            fields: me.fields
        };

        me.viewparams = SETTINGS.portfolio;
        DB.getParam("portfolio").then(function (doc) {
            if (doc)
                Ext.merge(me.viewparams, doc.value);
        });

    },


    makeCSSStyleOrdinarCell: function (value, me) {//return {tdCls:,fontWeight,bkg}
        var bgc;
        var tdCls;
        var isBold;
        if (value > 0) {
            tdCls = 'positive-cell';
            isBold = me.viewparams.display.positive.bold;
            bgc = me.viewparams.display.positive.bkg;
        } else if (value == 0) {
            tdCls = 'zero-cell'
            isBold = me.viewparams.display.zero.bold;
            bgc = me.viewparams.display.zero.bkg;
        } else {
            tdCls = 'negative-cell';
            isBold = me.viewparams.display.negative.bold;
            bgc = me.viewparams.display.negative.bkg;
        }
        return {tdCls: tdCls, fontWeight: (isBold ? 'bold' : 'normal'), bkg: bgc};
    },
    getCellClassByValue: function (v) {
        if (v == 0)
            return 'zero-cell';
        else
            return v < 0 ? 'negative-cell' : 'positive-cell';
    },


    /**
     * add/update/remove portfolio content handler
     * @param data
     * @param oper
     */
    fillSectors: function (data, oper) {
        var me =this, hasSector=0;
        const workData = data.filter(function(f){
                   if(me.sectorsInfo[f.position_id]) {
                       f = Object.assign(f, me.sectorsInfo[f.position_id]);
                       hasSector++;
                   }
                   return me.sectorsInfo[f.position_id] || (!!f.underlying  && f.type==1)
        })
        console.log('workData.length='+workData.length );
        if (hasSector === workData.length) {
            return Ext.Promise.resolve(data)
        } else {
            const reqs = workData.map(function (d) {
                if(!d.underlying) {
                    return d;
                }
                return me.iexCompanyService.get(d.underlying)
            })

            var deferred = new Ext.Deferred();
            Ext.Deferred.all(reqs).then(
                function (datas) {
                    workData.forEach(function (w, i) {
                        w.sectorName =  datas[i].sector || 'No Sector';
                        w.industryName = datas[i].industry || 'No Industry';
                        me.sectorsInfo[w.position_id] = {sectorName:w.sectorName, industryName:w.industryName};
                    })
                    console.log(workData)
                    deferred.resolve(workData);

                },
                function (err) {
                    console.log('ERRRRRRRRR' + err)
                    deferred.resolve(data)
                });
        }
        return deferred.promise

    },

    portfolioContentProcess: function (data, oper) {
        var me = this;
        if(!Array.isArray(data)) {
           data = [];
           return;
        }

//        console.log('$$$#1 $oper=' + oper + ':' + JSON.stringify(data));

        me.fillSectors(data).then(
            function(data) {
                var psService = CONTROLLER.getPSService();
                Ext.each(data, function (d) {
                    if (d.type==1 && (!oper || d.op == 1)) {// && d.type==1) { //full data
                        if (d.op==1 && d.position_id ) {
                            me.actualPositions.push(parseInt(d.position_id));
                        }
                        var countryObj = psService.getCountryById(d.country, d.currency);
                        if (countryObj) {
                            d.countryName = countryObj.name;
                            d.region = countryObj.region;
                            d.subRegion = countryObj.sub_region;
                        } else {
                            d.countryName = 'World';
                            d.region = '';
                            d.subRegion = '';
                        }


                        Ext.each(me.floatFields, function (f) {
                            d[f] = parseFloat(d[f])
                        });
                        Ext.each(me.intFields, function (f) {
                            d[f] = parseInt(d[f])
                        });

                    } else {
                        Ext.iterate(d, function (fld, value) {
                            if (me.floatFields.indexOf(fld) >= 0) {
                                d[fld] = parseFloat(d[fld]);
                            } else if (me.intFields.indexOf(fld) >= 0) {
                                d[fld] = parseInt(d[fld]);
                            }
                        });

                    }

                });
                if (oper) {
                    Ext.each(data, function (d) {
                        me.appendChanges(d, oper);
                    });

                } else {
                    if (me.view) {
                        me.view.setLoading(false);
                        me.gridData = me.getActulaTypes(data);
                        if (me.view.store) {
                            //   me.view.store.loadData(data);
                            if (me.viewparams) {
                                me.buildGrid();
                            } else {
                                me.portfolioGridChanged();
                            }
                        }
                    }
                }


            }
        )


    },

    getActulaTypes : function(ar) {
        var me = this;
        me.actualPositions = [];
        me.curbal = [];
        var rez = [];
        if (Array.isArray(ar)) {
            ar.map( function(r) {
                if (r.type == 1) {
                    me.actualPositions.push(parseInt(r.position_id));
                    rez.push(r);
                } else if (r.type == 10) {
                    me.curbal.push(r);
                }
            });
        }
        return rez;
    },

    isActualPosition: function(p){
        return this.actualPositions.indexOf(p) >= 0;
    },

    /*checkChanges: function () {
        var me = this;
        me.updateGridTimer = Ext.defer(function () {
            me.updateGridTimer = 0;
            me.applyChanges();
            me.checkChanges();
        }, 500);
    },*/

    appendChanges: function (d, oper) {

        var me = this;
        var rec = me.changes[d.position_id];
        if (me.isActualPosition(d.position_id)) {
            console.log('apply to '+d.position_id+' '+JSON.stringify(d));
            if (rec) {
                me.changes[d.position_id] = {data : Object.assign(rec.data, d), oper:2 }
            } else {
                me.changes[d.position_id] = {oper: oper, data: d};
            }
            me.applyChanges();
        }
    },

    applyChanges: function () {

        function applyChange(fld, val, rec ) {
            var delta = 'delta_' + fld,
                newDelta = val - rec[fld];
            if (newDelta != 0) {
                rec[delta] = newDelta;
                rec["_" + delta] = true;
            } else {
                rec[delta] = rec[delta] || 0;
            }

        }
        var me = this;
        Ext.iterate(me.changes, function (position_id, value) {
               var rec = _.find(me.gridData, function (d) {
                    return d.position_id == position_id;
                });
                if (value.data.op==2) {
                    var ind = me.gridData.indexOf(rec);
                    if (ind >= 0) {
                        me.gridData.splice(ind, 1);
                    }
                } else {
                    if (rec) {
                        if (value.oper == 2) {
                            Ext.iterate(value.data, function (fld, val) {
                                if (me.floatFields.indexOf(fld) >= 0) {
                                    applyChange(fld, val, rec);
                                }
                            });
                            Ext.apply(rec, value.data);
                            /*var newValues = me.calculateToday(rec, true);
                            if (newValues[0] != rec.resultToday) {
                                applyChange('resultToday', newValues[0], rec);
                                rec.resultToday = newValues[0];
                            }
                            if (newValues[1] != rec.resultTodayPercent) {
                                applyChange('resultTodayPercent', newValues[1], rec);
                                rec.resultTodayPercent = newValues[1];
                            }*/
                        } else if (value.oper == 3) {
                            var ind = me.gridData.indexOf(rec);
                            if (ind >= 0) {
                                me.gridData.splice(ind, 1);
                            }
                        }
                    } else {
                        me.gridData.push(value.data);
                    }
                }
           // }

        });
        if (Object.keys(me.changes).length > 0) {
            me.changes = {};
            me.buildGrid();
        }
    },
    //http://stackoverflow.com/questions/6913512/how-to-sort-an-array-of-objects-by-multiple-fields
//    sort(sort_by('city', { name: 'price',   primer: parseInt,   reverse: true    })
    sortBy: function () {
        var fields = [].slice.call(arguments),
            n_fields = fields.length;

        return function (A, B) {
            var a, b, field, key, primer, reverse, result;
            for (var i = 0, l = n_fields; i < l; i++) {
                result = 0;
                field = fields[i];

                key = typeof field === 'string' ? field : field.name;

                a = A[key];
                b = B[key];

                if (typeof field.primer !== 'undefined') {
                    a = field.primer(a);
                    b = field.primer(b);
                }

                reverse = (field.reverse) ? -1 : 1;

                if (a < b) result = reverse * -1;
                if (a > b) result = reverse * 1;
                if (result !== 0) break;
            }
            return result;
        }
    },



    buildGrid:function (addArray) {
        var me = this;
        var sumarizedFields = me.sumarizedFields;
        var sumFields = [];
        var rez = [];
        var sumFieldsCurrency = [];
        var currencyGroupNames = [];
        var sumFieldsUnderlying = [];
        var underlyingGroupNames = [];
        var sumFieldsSector = [];
        var sectorGroupNames = [];
        var sumFieldsIndustry = [];
        var industryGroupNames = [];
        var sumFieldsRegion = [];
        var regionGroupNames = [];
        var sumFieldsSubregion = [];
        var subregionGroupNames = [];
        var totals = {};
        var balanses = {};
        var notGrouped = [];
        var bufferedSumsNew = {};
        var showContractPosition = me.viewparams.contractPosition;
        createSSTD('positive-cell', me.viewparams.display.positive.bkg, me.viewparams.display.positive.color, me.viewparams.display.positive.bold);
        createSSTD('zero-cell', me.viewparams.display.zero.bkg, me.viewparams.display.zero.color, me.viewparams.display.zero.bold);
        createSSTD('negative-cell', me.viewparams.display.negative.bkg, me.viewparams.display.negative.color, me.viewparams.display.negative.bold);
        createSS('currency-exposure-header' , me.viewparams.display.currencyExposureHeader.bkg,
            me.viewparams.display.currencyExposureHeader.color, me.viewparams.display.currencyExposureHeader.bold);
        createSS('currency-exposure' , me.viewparams.display.currencyExposure.bkg,
            me.viewparams.display.currencyExposure.color, me.viewparams.display.currencyExposure.bold);

        var data = [];
        if (me.gridInitialized) {
            //copy only notsum row
            me.view.store.clearFilter();
            for (var j = 0; j < me.view.store.data.items.length; j++) {
                if (me.view.store.data.items[j].data.hasOwnProperty('css') && me.view.store.data.items[j].data.css.length > 0) continue;
                //if(!me.viewparams.showClosedPositions && me.view.store.data.items[j].data.Contracts==0) continue;
                data.push(me.view.store.data.items[j].data);
            }

            if (addArray){
                if (addArray instanceof Array) {
                    for (var i = 0; i < addArray.length; i++) {
                        //if(!me.viewparams.showClosedPositions && addArray[i].Contracts==0) continue;
                        data.push(addArray[i]);
                    }
                }
            } else {
                data = me.gridData;
            }
        } else {
            data = me.gridData;
            me.gridInitialized = true;
        }


        rez =  data.sort(me.sortBy('contract'));

        var group = me.viewparams.group;
        var groups = null;
        if (group != 'no') {
            groups = _.groupBy(rez, function (r) {
                if (group == "currency")
                    return  r.currency;
                else if (group == "underlying")
                    return r.underlying
                else if (group == "region")
                    return r.region;
                else {
                    return r.sector;
                }
            });
            if (!showContractPosition){
                for (var k in groups) {
                    groups[k] =  [];
                }
            }
        }
        // extract balances from each group
        balanses={};
        notGrouped = [];
        if ( SETTINGS.portfolio.currencyExposure && me.view.isWindowed) {
            var sumb = 0;
            for(var j=0; j < me.curbal.length;j++) {
                sumb+= Math.abs(me.curbal[j].invested);
                balanses[me.curbal[j]['currency']] =  me.curbal[j];
            }
            for(var j=0; j < me.curbal.length;j++) {
                balanses[me.curbal[j]['currency']].weight =  Math.abs(sumb) > 0  ? Math.abs(Math.round(10000 * me.curbal[j].invested/sumb)/100) : '';
            }
        }

        //calculate total
                    var rezTrg = [],
                        recCurrency = null;
                    if (me.viewparams.layout.total || me.viewparams.layout.currencyTotal || me.viewparams.layout.underlyingTotal
                        || me.viewparams.layout.sectorTotal  || me.viewparams.layout.industryTotal
                        || me.viewparams.layout.subregionTotal || me.viewparams.layout.regionTotal) {
                        for (var k in  me.sumarizedFields) {
                            sumFields.push(0);
                            sumFieldsCurrency.push([]); //accumulate sums for group
                            sumFieldsUnderlying.push([]); //accumulate sums for group
                            sumFieldsSector.push([]); //accumulate sums for group
                            sumFieldsIndustry.push([]);
                            sumFieldsSubregion.push([]);
                            sumFieldsRegion.push([]);
                        }
                        for (var j = 0; j < rez.length; j++) {
                            var rec = rez[j];
                            if (group == 'no' && showContractPosition ) {
                    rezTrg.push(rec);
                }

                for (var i = 0; i < sumarizedFields.length; i++) {
                    var f = sumarizedFields[i],
                        fval = rec[f];
                        if (!isNaN(fval)) {
                            sumFields[i] += fval;
                        }
                    if (me.viewparams.layout.currencyTotal) {
                        fillSumFields(currencyGroupNames, 'currency', sumFieldsCurrency, fval);
                    }
                    if (me.viewparams.layout.underlyingTotal) {
                        fillSumFields(underlyingGroupNames, 'underlying', sumFieldsUnderlying, fval);
                    }
                    if (me.viewparams.layout.industryTotal) {
                        fillSumFields(industryGroupNames, 'industryName', sumFieldsIndustry, fval);
                    }
                    if (me.viewparams.layout.sectorTotal) {
                        fillSumFields(sectorGroupNames, 'sectorName', sumFieldsSector, fval);
                    }
                    if (me.viewparams.layout.subregionTotal) {
                        fillSumFields(subregionGroupNames, 'subRegion', sumFieldsSubregion, fval);
                    }
                    if (me.viewparams.layout.regionTotal) {
                        fillSumFields(regionGroupNames, 'region', sumFieldsRegion, fval);
                    }

                }

            }
            if (me.viewparams.layout.currencyTotal && me.view.isWindowed) {
                addSumRows('total-row-currency', currencyGroupNames, sumFieldsCurrency, me.viewparams.display.currencyTotal, 'currency');
            }
            if (me.viewparams.layout.underlyingTotal) {
                addSumRows('total-row-underlying', underlyingGroupNames, sumFieldsUnderlying, me.viewparams.display.underlyingTotal, 'underlying');
            }
            if (me.viewparams.layout.industryTotal) {
                addSumRows('total-row-industry', industryGroupNames, sumFieldsIndustry, me.viewparams.display.industryTotal);
            }
            if (me.viewparams.layout.sectorTotal) {
                addSumRows('total-row-sector', sectorGroupNames, sumFieldsSector, me.viewparams.display.sectorTotal, 'sectorName');
            }
            if (me.viewparams.layout.subregionTotal) {
                addSumRows('total-row-subregion', subregionGroupNames, sumFieldsSubregion, me.viewparams.display.subregionTotal);
            }
            if (me.viewparams.layout.regionTotal) {
                addSumRows('total-row-region', regionGroupNames, sumFieldsRegion, me.viewparams.display.regionTotal, 'region');
            }
            if (me.viewparams.layout.total) {
                addSumRow('total-row', [], sumFields, -1, me.viewparams.display.total);
            }
        } else if(!groups && showContractPosition ) {
                        rezTrg = [].concat(rez);
        }


        if (groups) {
            var rezg = [], noGroup = null;
            if (group == "currency" && notGrouped.length > 0){
                rezg = rezg.concat(notGrouped);
            }

            for (var k in groups) {
                if (k=='' || k=='No Industry' || k == 'No Sector'){
                    noGroup = groups[k];
                } else {
                    rezg = rezg.concat(groups[k])
                }
            }
            if (noGroup && noGroup.length > 0){
                rezg = rezg.concat(noGroup);
            }
            rezTrg = rezg.concat(rezTrg);
        }
        if (Object.keys(balanses).length>0){
            rezTrg.push({contract:'Currency', currency:'Exposure', asText:true, css: 'currency-exposure-header', type:10});
            rezTrg.push({contract:'Currency', currency:'', position: 'In USD', invested: 'Weight', asText:true,
                css: 'currency-exposure-header', type:10});
            for (var key in balanses) {
                var rec = balanses[key];
                bal ={contract: 'Total '+ rec.currency, position:rec.invested, invested:rec.weight, css: 'currency-exposure', asText:true, type:10, cur: rec.currency}
                rezTrg.push(bal);
            }
        }

        me.setBarInfo(sumFields[me.todaySumIndexes[0]], sumFields[me.todaySumIndexes[1]]);
        me.view.store.loadData(rezTrg);
        me.bufferedSums = {};
        Ext.apply(me.bufferedSums, bufferedSumsNew);

        function fixCCSName(n){
            return n.replace(".","-").replace(" ","-");
        }

        function createSS(trclass, bkg, clr, isbold) {
            var bold = isbold ? 'bold' : 'normal';
            Ext.util.CSS.removeStyleSheet(trclass);
            Ext.util.CSS.createStyleSheet(
                '.' + trclass + ' .x-grid-cell{background-color:' + bkg + '; color:' + clr + ';font-weight:' + bold + ';}', trclass);
        }

        function createSSTD(trclass, bkg, clr, isbold) {
            var bold = isbold ? 'bold' : 'normal';
            Ext.util.CSS.removeStyleSheet(trclass);
            Ext.util.CSS.createStyleSheet(
                '.' + trclass + ' {background-color:' + bkg + '; color:' + clr + ';font-weight:' + bold + ';}', trclass);
        }

        function fillSumFields(groupNames, field, sumFields, fval){
            var ind = groupNames.indexOf(rec[field]);
            if (ind < 0) {
                groupNames.push(rec[field])
                ind = groupNames.length - 1;
                sumFields[i][ind] = fval;
            } else {
                if (isNaN(sumFields[i][ind]))sumFields[i][ind] = 0;
                sumFields[i][ind] += fval;
            }
        }

        function addSumRows(keyCSS, groupNames, groupSums, stlObj, groupingBy){
            const orderRows = [];
            var nord =0, lastOrd=groupNames.length-1;
            for (var j=0; j< groupNames.length;j++) {
                if (groupNames[j] == '' || groupNames[j] =='No Industry' || groupNames[j] == 'No Sector'){
                 //   var noGroup = groupNames.splice(j,1);
                   // groupNames.push(noGroup[0]);
                    orderRows[lastOrd--]=j;
                } else {
                    orderRows[nord++] = j;
                }
            }
            Ext.each(orderRows, function(ind){
                addSumRow(keyCSS, groupNames, groupSums, ind, stlObj, groupingBy);
            });
        }

        function toCCSClass(nm){
            return nm.replace(/[^\w]/g, "_");
        }
        function addSumRow(keyCSS, groupNames, groupSums, ind, stlObj, groupingBy){
            var isGrandTotal  = ind < 0,
                keyCSSc = keyCSS + (isGrandTotal ? '' : '_' + toCCSClass(groupNames[ind])),
                fld, index, sum,
                nr = {};
            for (var ifd in me.fields) {
                fld = me.fields[ifd];
                index = sumarizedFields.indexOf(fld);
                sum =  index >= 0 ?
                    isGrandTotal ? groupSums[index] : groupSums[index][ind]
                    : null;
                nr[fld] = sum;

                if (me.bufferedSums && me.bufferedSums[keyCSSc]){
                    var delta = 'delta_' + fld,
                        newDelta = sum - me.bufferedSums[keyCSSc][fld] ;
                    if (newDelta != 0) {
                        nr[delta] = newDelta;
                        nr["_" + delta]= true;
                    } else {
                        nr[delta] = nr[delta] || 0;
                    }
                }
                //if (index >= 0)
                //    totals[keyCSSc + '_' + fld] = nr[fld];
            }
            nr["contract"] = "Total " + (isGrandTotal ? '' : groupNames[ind]);
            nr["css"] = fixCCSName(keyCSSc);
            createSS(nr["css"], stlObj.bkg, stlObj.color, stlObj.bold);

            if (!!groupingBy && group == groupingBy){
                if (groups.hasOwnProperty(groupNames[ind]))
                    groups[groupNames[ind]].push(nr);
                else
                    groups[groupNames[ind]] = [nr];//without ordinal
            } else {
                rezTrg = rezTrg.concat([nr]);
            }
            bufferedSumsNew[keyCSSc] = nr;
        }
    },

    setTitle:function(){

        var me = this,
            w = this.view.up('window'),
            ps = CONTROLLER.getPSService();


        function psinit() {
            ps.init(function () {
                var p = ps.portfolios.find(function (p) {
                    return p.portfolio_id == me.portfolio_id
                });
                if (p) {
                    if (ps.countries) {
                        nm = p.name;
                        me.lookupReference('flag').setSrc('Images/Flags/50x50/' + ps.getCountryByCurrency(p.currency).replace(" ", "-") + '.png');
                        w.setTitle(STRINGS.get('portfolio') + ' ' + nm);
                    } else {
                        Ext.defer(psinit, 500);
                    }

                }
            });
        }

        if (w){
            var nm = this.view.record ? this.view.record.name : '',
                currency = this.view.record ? this.view.record.currency : '';
            if(!nm || ! ps.countries) {
                psinit();
            } else {
                w.setTitle(STRINGS.get('portfolio') + ' '+nm);
                me.lookupReference('flag').setSrc('Images/Flags/50x50/' + ps.getCountryByCurrency(currency).replace(" ", "-") + '.png');

            }
            this.lookupReference('portfolios').setValue(me.portfolio_id);
        }
    },

    setDynamic:function(r){
        this.view.record = r;
        this.portfolio_id = this.view.portfolio_id = r.portfolio_id;
        this.setTitle();
        this.prepareData();
    },


    portfoliosRowChanged : function (rowObj, id) {
        var me = this;
        if (!me.view.up('window') || !me.view.up('window').isVisible()){
            return;
        }
        if (me.view.isDynamic)
            me.setDynamic(rowObj.record);
        else
            me.currentPortfolioRecord = rowObj.record;
    },

    settingsButton : function(widget, event) {
        WINDOWSMNG.createOneWindow('top.view.settings.Settings', {tab:'portfolio'})

    },

    selectPortfolioHandler: function(combo, record, eOpts){
        if (record && record.data)
            this.setDynamic(record.data);
    },


    dynamicButton: function (btn) {
        var view = this.view;
        view.isDynamic = btn.pressed;
        if (view.isDynamic && this.currentPortfolioRecord){
            this.setDynamic(this.currentPortfolioRecord);
        }
    },

    dynamicButtonMaster: function (btn) {
      var view = this.view;
      view.isDynamicMaster = btn.pressed;
    },

    beforeDropProvider: function (node, data, overModel, dropPosition, dropHandlers) {
        var record = data.records[0];
        if (record) {
            this.setDynamic(record.data);
        }
        return true;
    },

    setBarInfo:function (val, perc) {
      val = Math.round(val*100)/100;
      perc = Math.round(perc*100)/100;
      var s = Ext.String.format('<div>'+
          '<div style="color:{0}" >Daily:  <div style="color:{0};font-weight:bold;font-size:16px;float:right">{1}</div></div>'+
          '<div style="color:{0};display:none;font-size:9px;">Since prior Close <div style="font-size:14px;float:right">{2}%</div></div></div>',
            val < 0 ? '#800000' : '#008000',  val, perc);
      this.lookupReference('barInfo').setHtml(s);
    },
    test1:function(){
        this.applyChanges();
    },

    showGridContextMenu: function(view,record,item,index, e) {
        e.stopEvent();
        var me = this;//view.ownerCt.ownerCt.controller;
        me.contextRecordData = record.data;
        if (!me.gridContextMenu){
            me.gridContextMenu = Ext.create('Ext.menu.Menu', {
                items: [
                    Ext.create('Ext.Action', {
                        iconCls: 'icon-remove-symbol',
                        text: STRINGS.get('portfolioRemove'),
                        handler: function (widget, event) {
                            if (!me.orderService) {
                              me.orderService = Ext.create('top.service.OrderService');
                            }
                          me.orderService.closeTrade(me.portfolio_id, me.contextRecordData);
                      /*      var s = Ext.String.format(STRINGS.get('confirmCloseBalance'), me.contextRecordData.cur);
                            Ext.MessageBox.confirm(me.contextRecordData.cur, s, function (choice) {
                                    if (choice == 'yes') {
                                        var rec = Object.assign({}, me.contextRecordData);
                                        rec.currency = rec.cur;
                                        rec.Symbol = rec.currency+'/USD';
                                        rec.currency = me.contextRecordData.cur;
                                        rec.volume = rec.invested;
                                        WINDOWSMNG.recreateOneWindow('top.view.order.orderWin', {
                                            record: rec,
                                            isTrade: true,
                                            isPS: true,
                                            symbol: rec.Symbol,
                                            priceColumnName: me.contextRecordColumnName
                                        });
                                    }
                                });
*/

                        }

                    })]
            })
        }
        if (record.data.type && record.data.underlying) {
            me.gridContextMenu.items.items[0].text = 'Close position '+ record.data.underlying;
            me.gridContextMenu.showAt(e.getXY());
        }

    },
  selectGridRow :	function (view, record, index, eOpts) {
    console.log("row changed %j", record);
    if (this.view.isDynamicMaster) {
      WINDOWSMNG.fireEvent('portfolio_content_row_change', {record: { Symbol:record.data.underlying}});
    }
  },


})

/*
 {"position_id":"71","type":"1","contract":"^GDAXI","currency":"EUR","position":"10","contracts":"10","invested":"900.000","fee":"2.000","invested_pc":"6691.468","fee_pc":"2.000","theo_price":"11698.700","delta":"1.000","gamma":"0.000","vega":"0.000","speed":"0.000","charm":"0.000","color":"0.000","theta":"0.000","marketPrice":"11698.700","marketValue":"116987.000","marketValue_pc":"15722.877","result":"116085.000","result_pc":"9029.408","basePrice":"11698.700"}]
 */
/*
 Add new
 $PS> <cmd _name="Add_TRADE" PORTFOLIO_ID="49" TYPE="1" SYMBOL="MSFT" CURRENCY="USD" SIDE="B" PRICE="64.63" VOLUME="100" FEE="2" messageId="19" />
 PSService.js:181 $PS:$ MESSAGE
 PSService.js:247 $PS< id=19 <row op="1" trade_id="108" type="1" state="1" side="B" portfolio="qqqqq" price="64.630000" currency="USD" volume="100" fee="2.000000" underlying="Microsoft Corporation" contract="Spot" instrument="MSFT" user="Lars" trade_time="2017-02-13T21:19:25.917"/>
 PSService.js:259 $PS fn return =<row op="1" trade_id="108" type="1" state="1" side="B" portfolio="qqqqq" price="64.630000" currency="USD" volume="100" fee="2.000000" underlying="Microsoft Corporation" contract="Spot" instrument="MSFT" user="Lars" trade_time="2017-02-13T21:19:25.917"/>
 PSService.js:181 $PS:$ MESSAGE
 PSService.js:247 $PS< id=18 <row position_id="87" invested="-57867.900"/><row position_id="87" invested="-57867.900"/><row position_id="88" op="1" type="1" underlying="Microsoft Corporation" contract="MSFT" currency="USD" sector="45103010" country="840" position="100" contracts="100" invested="6463.000" fee="2.000" invested_pc="6463.000" fee_pc="2.000" theo_price="64.000" delta="1.000" marketPrice="64.000" marketValue="6400.000" marketValue_pc="6400.000" basePrice="64.000" close="64.000"/>
 PSService.js:259 $PS fn return =<row position_id="87" invested="-57867.900"/><row position_id="87" invested="-57867.900"/><row position_id="88" op="1" type="1" underlying="Microsoft Corporation" contract="MSFT" currency="USD" sector="45103010" country="840" position="100" contracts="100" invested="6463.000" fee="2.000" invested_pc="6463.000" fee_pc="2.000" theo_price="64.000" delta="1.000" marketPrice="64.000" marketValue="6400.000" marketValue_pc="6400.000" basePrice="64.000" close="64.000"/>
 portfolioContentController.js:327 $oper=2:[{"position_id":"87","invested":"-57867.900"},{"position_id":"87","invested":"-57867.900"},{"position_id":"88","op":"1","type":"1","underlying":"Microsoft Corporation","contract":"MSFT","currency":"USD","sector":"45103010","country":"840","position":"100","contracts":"100","invested":"6463.000","fee":"2.000","invested_pc":"6463.000","fee_pc":"2.000","theo_price":"64.000","delta":"1.000","marketPrice":"64.000","marketValue":"6400.000","marketValue_pc":"6400.000","basePrice":"64.000","close":"64.000"}]
 PSService.js:181 $PS:$ MESSAGE
 PSService.js:247 $PS< id=8 <row position_id="56" marketValue_pc="51100.953" result_pc="3531.868"/><row position_id="58" marketValue_pc="105719.698" result_pc="9070.455"/><row position_id="59" marketValue_pc="24014.696" result_pc="964.964"/><row position_id="60" marketValue_pc="57370.507" result_pc="864.389"/><row position_id="61" marketValue_pc="78834.246" result_pc="5971.673"/><row position_id="71" marketValue_pc="867695.074" result_pc="861001.606"/>
 PSService.js:259 $PS fn return =<row position_id="56" marketValue_pc="51100.953" result_pc="3531.868"/><row position_id="58" marketValue_pc="105719.698" result_pc="9070.455"/><row position_id="59" marketValue_pc="24014.696" result_pc="964.964"/><row position_id="60" marketValue_pc="57370.507" result_pc="864.389"/><row position_id="61" marketValue_pc="78834.246" result_pc="5971.673"/><row position_id="71" marketValue_pc="867695.074" result_pc="861001.606"/>
 PSService.js:181 $PS:$ MESSAGE
 PSService.js:247 $PS< id=8 <row position_id="56" marketValue_pc="51103.364" result_pc="3534.279"/><row position_id="58" marketValue_pc="105724.686" result_pc="9075.442"/><row position_id="59" marketValue_pc="24015.829" result_pc="966.097"/><row position_id="60" marketValue_pc="57373.213" result_pc="867.096"/><row position_id="61" marketValue_pc="78837.965" result_pc="5975.393"/><row position_id="66" marketValue_pc="33387.547" result_pc="1843.091"/><row position_id="68" marketValue_pc="154482.821" result_pc="5967.161"/><row position_id="69" marketValue_pc="502383.158" result_pc="2924.117"/><row position_id="70" marketValue_pc="586950.989" result_pc="45740.982"/><row position_id="71" marketValue_pc="867736.011" result_pc="861042.542"/>
 PSService.js:259 $PS fn return =<row position_id="56" marketValue_pc="51103.364" result_pc="3534.279"/><row position_id="58" marketValue_pc="105724.686" result_pc="9075.442"/><row position_id="59" marketValue_pc="24015.829" result_pc="966.097"/><row position_id="60" marketValue_pc="57373.213" result_pc="867.096"/><row position_id="61" marketValue_pc="78837.965" result_pc="5975.393"/><row position_id="66" marketValue_pc="33387.547" result_pc="1843.091"/><row position_id="68" marketValue_pc="154482.821" result_pc="5967.161"/><row position_id="69" marketValue_pc="502383.158" result_pc="2924.117"/><row position_id="70" marketValue_pc="586950.989" result_pc="45740.982"/><row position_id="71" marketValue_pc="867736.011" result_pc="861042.542"/>
 */