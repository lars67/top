Ext.define('top.view.portfolio.portfolioManagerController', {
    extend: 'Ext.app.ViewController',
    requires:['top.service.DataSubscriber', 'top.service.PSService', 'top.view.portfolio.portfolioForm',
        'top.view.portfolio.portfolioContent','top.view.portfolio.portfolioCurrencyExposure',
        'top.view.portfolio.portfolioLargestHoldings', 'top.view.portfolio.portfolioCharts',
         'top.view.portfolio.perfomanceChart', 'top.view.portfolio.portfolioSectorChart'],
    alias: 'controller.portfoliomanager',
    closing : false,
    subComponents : [],
    typePortfolios : ["Trade", "Summation"],
    gridData : [],
    sharedPortfolios: [],



    fields: ["name",  "currency", "type", "share", "portfolio_id", "user"],
    defaultColumns:["name", "type", "currency", "user"],
    getWinConfig:function (par) {
        var obj = {
            width:700,
            height:500,
            animCollapse:false,
            border:false,
            needSnapshot:true,
            showLoading: false,
            layoutable:true,
            isWindowed:true,
            maximizable:true,
            title: STRINGS.get('portfolioGrid'),
            layout:'fit'};
        Ext.apply(obj, par);
        return obj;
    },
    getSnapshot:function () {
        var me = this,
                view = this.portfolioTab,
                cols = this.grid.columns || this.grid.columnManager.getColumns(),
                cols = top.tools.Util.prepareGridColumns(cols);
        return this.view.getSnapshot(
            {
                columns:cols
            });
    },

    onShowWin: function(){
        var contr = this,
            w = this.view.up('window');

        w.setIconCls('portfolio-position');
        contr.portfolioTab = contr.getView().items.items[0],
        contr.reqSubTab = contr.getView().items.items[1];
        contr.subscribersTab = contr.getView().items.items[2];
        contr.subscriptionsTab = contr.getView().items.items[3];

        contr.grid = contr.portfolioTab.items.items[0];//getView().down('gridpanel');
       contr.tree = contr.portfolioTab.items.items[2];//.getView().down('treepanel');
        contr.psService = CONTROLLER.getPSService();
        contr.grid.setLoading(true);
        contr.psService.init( function() {
            contr.loadPrortfolios.call(contr);

        });
        if (!contr.message_type_1Set) {
            contr.psService.on('message_type_1', contr.onMessage1, contr);
            contr.message_type_1Set = true;
        }
    },

    loadPrortfolios: function() {
        var me = this;
            data = me.psService.portfolios.concat();
            console.log('portfolios '+ JSON.stringify(data));
            me.grid.setLoading(false);
            if (typeof data === 'string') {
                me.gridData = [];
            } else {
                me.gridData = data;
                 me.portfoliosProcess(data);

            }
    },


    prepareGrid: function() {
        var me = this;
        me.portfolioTab = me.getView().items[0],
        me.reqSubTab = me.getView().items[1];
        me.subscribersTab = me.getView().items[2];
        me.subscriptionsTab = me.getView().items[3];

        var grid = me.portfolioTab.items[0],
            tree = me.portfolioTab.items[1],
            tempColumns = [];
        grid.columns = [];
        me.innerNodes = {};

        function gs(v) {
            return parseInt(v) >= 0 ? '' : 'style=\'color:#800\'';
        }
        function setMeta(meta, rec) {
            var tooltip = Ext.String.format('<table style=\' border-collapse: collapse; min-width:200px\'> \
                <tr style=\'border-bottom:1px solid gray;\'><td ><b>{0}</b></td><td></td></tr> \
                <tr><td>Balanse</td><td {5}>{1}</td></tr> \
                <tr><td>Result</td><td {6}>{2}</td></tr> \
                <tr><td>Int Rate</td><td {7}>{3}</td></tr> \
                <tr><td>Beta base</td><td>{4}</td></tr> \
                </table>',
                rec.data.name, rec.data.account_balance, rec.data.accumulate_result, rec.data.IR, rec.data.beta_base,
                gs(rec.data.account_balance), gs(rec.data.accumulate_result), gs(rec.data.IR));
            //tooltip= Ext.String.format('<table> <tr><td>{0}</td></tr></table>',rec.data.name);
            meta.tdAttr = 'data-qtip="' + tooltip + '"';
        }
        for (var j = 0; j < me.fields.length; j++) {
            // var t = me.defaultColumnsProp.hasOwnProperty(me.fields[j]) ? me.defaultColumnsProp[me.fields[j]] : 'string';
            var t = 'string';
            var col = {text:top.tools.Util.getColumnText(me.fields[j], 'portfolioColumns'),
                dataIndex: me.fields[j],
                hidden: me.defaultColumns.indexOf(me.fields[j]) < 0,
                type: t
            }
            if (t == 'float' || t == 'int')
                col.align = 'right';
            tempColumns.push(col);//grid.columns.push(col);
            if (me.fields[j] == "share"){
                col.renderer = function symbolRenderer(val, meta, rec) {
                    return val;//Ext.String.format('<span style="background:url(Images/Flags/16x16/{1}.png) left center no-repeat;padding-left: 18px;color:black">{0}</span>', val, rec.data.CountryName.replace(" ", "-"));
                };
            } else if(me.fields[j] == "user"){
                col.renderer = function typeRenderer(val, meta, rec) {
                    setMeta(meta, rec)
                    return val || me.psService.ps.login;
                };
            } else if(me.fields[j] == "type"){
                col.renderer = function typeRenderer(val, meta, rec) {
                    setMeta(meta, rec)
                    var ind = parseInt(val)-1;
                    return ind >= 0 ? me.typePortfolios[ind] : '';
                };
            } else if(me.fields[j] == "currency"){
                col.text = 'Forex';
                col.renderer = function currencyRenderer(val, meta, rec) {
                    setMeta(meta, rec)
                    return Ext.String.format('<span style="background:url(Images/Flags/16x16/{1}.png) left center no-repeat;padding-left: 18px;color:black">{0}</span>', val,
                        me.psService.getCountryByCurrency(rec.data.currency).replace(" ", "-"));
                }

            } else if(me.fields[j] == "name"){
                //col.flex = 1;
                col.renderer = function nameRenderer(val, meta, rec) {
                    setMeta(meta, rec)
                    if (rec.data.type == 1) {
                        meta.css =  'portfolio-position portfolio-row-icon';
                    } else {
                        meta.css = 'portfolio-summation portfolio-row-icon';
                    }
                    return val;//Ext.String.format('<span style="background:url(Images/Flags/16x16/{1}.png) left center no-repeat;padding-left: 18px;color:black">{0}</span>', val, rec.data.CountryName.replace(" ", "-"));
                };
            } else  {
                col.renderer = function nameRenderer(val, meta, rec) {
                    setMeta(meta, rec)
                    return val;
                }

            }
        }
        grid.columns = top.tools.Util.setGridColumnsOrder(me.view.config.columns, tempColumns);
        grid.store = {
            data: me.gridData,
            fields: me.fields
        };

        me.treeContextMenu = Ext.create('Ext.menu.Menu', {
            items: [
               Ext.create('Ext.Action', {
                    iconCls:'icon-portfolio',
                    text:STRINGS.get('portfolioContent'),
                   handler:function (widget, event) {
                        var rec = me.gridData.find(function(r){
                            return r.portfolio_id = me.treeContextRecordData.data.portfolio_id;
                        })
                        WINDOWSMNG.createOneWindow('top.view.portfolio.portfolioContent', {manager: me,  record:rec});
                    }

                }),
                '-',
                Ext.create('Ext.Action', {
                    iconCls:'icon-remove-symbol',
                    text:STRINGS.get('Remove'),
                    handler:function (widget, event) {
                        var cid = me.treeContextRecordData.data.portfolio_id;
                        var pid = me.treeContextRecordData.parentNode.data.portfolio_id;

                        Ext.MessageBox.confirm(STRINGS.get('confirmRemovePortfolioComponent'),
                            STRINGS.get('likeRemovePortfolioComponent') +' '+ me.treeContextRecordData.data.name + " ?", function (choice) {
                                if (choice == 'yes') {
                                    me.psService.sendCommand('REMOVE_PORTFOLIO_COMPONENT', {component_id:cid, portfolio_id: pid}, {one:true, decode:true, handler:function(data,qid, res){
                                        if (CONTROLLER.alert("REMOVE_PORTFOLIO_COMPONENT", data)) {
                                            WINDOWSMNG.fireEvent('portfolios_row_change', {record:me.treeContextRecordData.parentNode.data});
                                            //me.portfoliosComponentProcess({portfolio_id: data[0].component_id, isComponent: true}, pid, 3);
                                            //просто убираем component
                                            me.treeContextRecordData.parentNode.removeChild(me.treeContextRecordData);
                                        };
                                    }});
                                }
                            });



                    }

                }),
                '-',
                Ext.create('Ext.Action', {
                    iconCls:'icon-portfolio',
                    text:STRINGS.get('Portfolio Charts'),
                    handler:function (widget, event) {
                        WINDOWSMNG.createOneWindow('top.view.portfolio.portfolioCharts', {portfolio_id:me.treeContextRecordData.data.portfolio_id,  record:me.treeContextRecordData.data});
                    }

                }),
                Ext.create('Ext.Action', {
                    iconCls:'icon-portfolio',
                    text:STRINGS.get('currencyExposure'),
                    handler:function (widget, event) {
                        WINDOWSMNG.createOneWindow('top.view.portfolio.portfolioCurrencyExposure', {portfolio_id:me.treeContextRecordData.data.portfolio_id,  record:me.treeContextRecordData.data});
                    }

                }),
                Ext.create('Ext.Action', {
                    iconCls:'icon-portfolio',
                    text:STRINGS.get('largestHoldings'),
                    handler:function (widget, event) {
                        WINDOWSMNG.createOneWindow('top.view.portfolio.portfolioLargestHoldings', {portfolio_id:me.treeContextRecordData.data.portfolio_id,  record:me.treeContextRecordData.data});
                    }

                }),
                Ext.create('Ext.Action', {
                    iconCls:'icon-portfolio',
                    text:STRINGS.get('sectorChart'),
                    handler:function (widget, event) {
                        WINDOWSMNG.createOneWindow('top.view.portfolio.portfolioSectorChart', {portfolio_id:me.treeContextRecordData.data.portfolio_id,  record:me.treeContextRecordData.data});
                    }

                }),
                Ext.create('Ext.Action', {
                    iconCls:'icon-portfolio',
                    text:STRINGS.get('Perfomance Chart'),
                    handler:function (widget, event) {
                        WINDOWSMNG.createWindow('top.view.portfolio.perfomanceChart', {portfolio_id:me.treeContextRecordData.data.portfolio_id,  record:me.treeContextRecordData.data});
                    }
                }),
                Ext.create('Ext.Action', {
                    iconCls:'icon-portfolio',
                    text:STRINGS.get('portfolioRegion'),
                    handler:function (widget, event) {
                        WINDOWSMNG.createOneWindow('top.view.portfolio.portfolioRegionChart', {portfolio_id:me.treeContextRecordData.data.portfolio_id,  record:me.treeContextRecordData.data});
                    }

                })
            ]
        });

    },
    /**
     * add/update/remove portfolio handler
     * @param data
     * @param oper
     */
    portfoliosProcess: function(data, oper){
        var me = this;
        console.log("portfoliosProcess data ", data, 'oper ', oper);
        if (me.closing || me.isDestroyed){
            return;
        }
        if (oper) {
            if (oper == 1){
                    me.grid.store.add(data);
                    Ext.each(data, function(d){
                        me.subComponents.push(me.subscribeComponent(d));
                    });
                    if (data && data.length > 0 && data[0].type == 2){
                        me.appendSummationToTree(data);
                    }
            } else {
                data.forEach (function(data0) {
                    var rec = me.grid.store.findRecord("portfolio_id", data0.portfolio_id);
                    if (rec) {
                        if (oper == 3) {
                            //$TV me.unsubscribeComponent(rec);
                            me.grid.store.remove(rec);
                            me.removePrortfolioInTree(data0, rec.data.type == 2);//:me.removeSummationFromTree(data);
                        } else if (oper == 2) {
                            Ext.apply(rec.data, data0);
                            me.grid.getView().refreshNode(rec);
                            me.updatePrortfolioInTree(data0);
                        }
                    }
                });
            }
        } else {
            me.grid.setLoading(false);
            me.lookupReference('top').setDisabled(false);
            me.gridData = data;
            if (me.grid.store){
                me.grid.store.loadData(data);
                if (!me.psService.countries) {
                    Ext.defer( function(){
                        me.grid.store.loadData(me.gridData);
                        me.sharedPortfoliosProcess();
                    }, 500)
                } else {
                    me.sharedPortfoliosProcess();
                }

            }
            me.buildTree();
        }
    },
    /**
     * * add/update/remove portfolio component  handler
     * @param data
     * @param oper
     */
    portfoliosComponentProcess: function(data, parentId, oper){
            var me = this;
        console.log("portfoliosComponentProcess %j", data);
        if(me.closing){
            return;
        }
        if (oper) {
            if (oper == 3){
                me.removePrortfolioComponent(data, parentId);
            } else if (oper == 2){
            } else if (oper == 1){
                me.appendPrortfolioComponent(data, parentId);
            }
        } else {
            me.appendPrortfolioComponent(data, parentId);
        }
    },

    subscribeComponent: function(portfolio){
        var me = this;

        if (!me.portfoliosComponentProcessBinded){
            me.portfoliosComponentProcessBinded = me.portfoliosComponentProcess.bind(me);
        }
        me.psService.sendCommand('PORTFOLIO_COMPONENTS', {portfolio_id: portfolio.portfolio_id}, {one:true,
            handler: function(data){
                me.portfoliosComponentProcessBinded(data, portfolio.portfolio_id);
            }
        })
        return {portfolioId: portfolio.portfolio_id, subscriber: null, config:null};
    },

    unsubscribeComponent: function(portfolio){
        var me = this;
        for (var i=0; i < me.subComponents.length; i++){
            if (portfolio.portfolio_id ==  me.subComponents[i].portfolioId){
                if (me.subComponents[i].subscriber) {
                    me.subComponents[i].subscriber.unsubscribe(me.subComponents[i].config);
                }
                me.subComponents.splice(i, 1);
                break;
            }
        }
    },

    appendSummationToTree:function(comp){
        var me = this,
            root = me.tree.getRootNode(),
            comps =  comp instanceof Array ? comp : [comp];
        Ext.each(comps, function(c){
            var s = {id:  Ext.id(), children:[], iconCls:'portfolio-summation'};
            Ext.apply(s, c);
            root.appendChild(s);
        });
    },

    updatePrortfolioInTree:function(comp){
        var me = this,
            root = me.tree.store.getRoot(),
            nodes = me.findNodesByFieldValue(me.tree.getRootNode(), 'portfolio_id', comp.portfolio_id);
        Ext.each(nodes, function(n){
            n.name = comp.name;
            n.share = comp.share;
            n.set( 'name', comp.name);
        });

    },

    fillChildsComponents:function(n, cid, added){
        var me = this;
        if (me.innerNodes.hasOwnProperty(cid)){
            if ( added.indexOf(n)>=0){
                return;
            }
            while(n.firstChild) {
                n.removeChild(n.firstChild);
            }
            Ext.each(me.innerNodes[cid], function(c){
                if (c.Type == 1){
                    c.leaf = true;
                    c.hicon = null;
                }
                c.id =  Ext.id();
                c.iconCls = c.Type == 1 ? 'portfolio-position' : 'portfolio-summation';
                var cnode = n.appendChild(c);
                if (c.Type == 2){
                    me.fillChildsComponents(cnode, c.ComponentId, added);
                }
            });
        }
    },

    appendPrortfolioComponent: function(comp, parentId){
        var me = this,
            added = [],
            comps =  comp instanceof Array ? comp : [comp];

        //insert componentId to parentId node
        Ext.each(comps, function(c){
            var //parentId = c.portfolio_id,
                root = me.tree.getRootNode(),
                par = root.findChild("portfolio_id", parentId, true);
            /*if (!me.innerNodes[parentId]){
                me.innerNodes[parentId] = [];
            }
            me.innerNodes[parentId].push(c);*/
            if (!c.type && c.type) {
                c.type = c.type;
                delete c.type;
            }
            if (par) {
                if (c.type == 1){
                    c.leaf = true;
                    c.hicon = null;
                }
                c.id =  Ext.id();
                c.iconCls = c.type == 1 ? 'portfolio-position' : 'portfolio-summation';
                var cnode = par.appendChild(c);
               // if (c.type==1){
                    added.push(cnode);
                //}
            }

        });
        //replace ol
       /* var sumNodes = me.getAllSumNodes();
        Ext.each(sumNodes, function(n){
            var cid = n.data.ComponentId;
            me.fillChildsComponents(n, cid, added);
        });*/

    },

    removeNodeWithChilds: function(n){
        var me = this;
        if (n) {
            Ext.each(n.childNodes, function(c){
                me.removeNodeWithChilds(c)
            });
            // me.tree.store.remove(n);
            if (n.parentNode) {
                n.parentNode.removeChild(n);
            }

        }
    },

    // remove comps[].portfolio_id  from parentId
    removePrortfolioComponent: function(comps, parentId){//<msg><cmd _Op="3"><data><rec PortfolioId="11" ComponentId="10"/></data></cmd></msg>
        var me = this;
        Ext.each(comps, function(comp){
            recTrg = null,
                isComponent = comps.isComponent;
                me.removeNodeFromParent(parentId, comps.portfolio_id);

            /*Ext.each(me.findNodes({ComponentId: comp.ComponentId, PortfolioId:comp.PortfolioId}), function(rec){
                me.removeNodeWithChilds(rec);
            });
            if (isComponent) {
                Ext.each(me.innerNodes[comp.PortfolioId], function(c, i){
                    if (c){
                        if(c.ComponentId == comp.ComponentId && comp.PortfolioId == c.PortfolioId){
                            var remNode = me.innerNodes[comp.PortfolioId].splice(i,1);
                        }
                    }
                });
            }*/
        });
    },


    removePrortfolioInTree: function(port, isSum){//<msg><cmd _Op="3"><data><rec PKID="10"/></data></cmd></msg>
        var me = this,
            nodes = me.findNodesByFieldValue(me.tree.getRootNode(), 'portfolio_id', port.portfolio_id);
        Ext.each(nodes, function(n){
            n.parentNode.removeChild(n);
        });
    },

    beforeAddToSumComponent: function (node, data, overModel, dropPosition, dropHandlers) {
        var me = this,
            record = data.records[0];
        if (record.store !== this.getStore()) {
            // Record from the grid. Take a copy ourselves
            // because the built-in copying messes it up.
            /* var copy = {children: []};
             Ext.iterate(record.data,function(field,value){
             copy[field] = value;
             })
             data.records = [copy];*/
            dropHandlers.wait = true;
            var isInnerDrag = data.view.xtype != "gridview";
            //if(isInnerDrag) return false;
            var trg = this.tree.getView().getRecord(node)
            if (trg.data.type == 1 ){
                trg = trg.parentNode;
            }
            console.log("PortfolioId:%s, ComponentId:%s", trg.data.portfolio_id, record.data.portfolio_id );
            var rid = record.data.portfolio_id;//isInnerDrag ? record.data.ComponentId : record.data.portfolio_id;
            var pid = trg.data.portfolio_id;//trg.data.ComponentId || trg.data.portfolio_id;//depth
            me.psService.sendCommand('ADD_PORTFOLIO_COMPONENT', {portfolio_id:pid, component_id: rid}, {one:true, decode:true, handler:function(data, qid, res){
                if (CONTROLLER.alert("ADD_PORTFOLIO_COMPONENT", data)) {
                    //add component
                  WINDOWSMNG.fireEvent('portfolios_row_change', {record:trg.data});
                  me.portfoliosComponentProcess(record.data, pid,  1);
                }

            }});
        }
        return true;
    },


    getAllSumNodes: function(node){
        var me = this,
            allNodes = [];
        node = node ||  me.tree.getRootNode();
        checkNode(node);

        function checkNode(node){
            if(!node.isLeaf()){
                allNodes.push(node);
                node.eachChild(
                    function(n){
                        checkNode(n);
                    });
            }
        }
        return allNodes;
    },


    findNodes: function(trg){
        var me = this,
            rez = [],
            store = me.tree.store;

        function checkItem(item){
            var isFind = true;
            for (var k in trg){
                if (trg[k] != item.data[k]){
                    isFind = false;
                    break;
                }
            }
            return isFind;
        }
        function find(data){
            Ext.each(data, function(d){
                if (checkItem(d)) {
                    if (rez.indexOf(d)<0){
                        rez.push(d);
                    }
                }
                find(d.childNodes);
            });
        }
        find(store.data.items);
        return rez;
    },

    /**
     * Build initial tree (top level nodes
     */
    buildTree: function(){
        var me = this,
            sums = [];
        me.tree.setLoading(false);
        Ext.each(me.gridData, function(d){
            if (d.type == 2){
                var s = {id:  Ext.id(), children:[], iconCls:'portfolio-summation'};
                me.subComponents.push(me.subscribeComponent(d));
                Ext.apply(s, d);
                sums.push(s);
            }
        });

        var store = Ext.create('Ext.data.TreeStore', {
            //model: 'top.model.PortfolioComponent',
            root: {
                children: sums
            },
            folderSort:true
        });

        me.tree.reconfigure(store);
    },

    addPortfolio: function(){
        var w = WINDOWSMNG.createOneWindow('top.view.portfolio.portfolioForm', {manager: this});
    },

//( this, record, item, index, e, eOpts )
    removePortfolio: function(view,record,item,index, e){
        e.stopEvent();
        var me = view.ownerCt.ownerCt.ownerCt.controller;
        me.contextRecordData = record.data;
        if (!me.gridContextMenu){
            me.shareAction = Ext.create('Ext.Action', {
                iconCls:'portfolio-share',
                text:STRINGS.get('makeSharable'),
                hidden: me.contextRecordData.share != "0",
                handler:function (widget, event) {
                    me.updateCurrentPortfolio({share: 2});
                }
            });
                me.stopShareAction =  Ext.create('Ext.Action', {
                    iconCls:'portfolio-notshare',
                    text:STRINGS.get('stopShare'),
                    hidden: me.contextRecordData.share == "0",
                    handler:function (widget, event) {
                        me.updateCurrentPortfolio({share: 0});
                    }
                });

                me.gridContextMenu = Ext.create('Ext.menu.Menu', {
                items:[
                    Ext.create('Ext.Action', {
                        iconCls:'icon-remove-symbol',
                        text:STRINGS.get('portfolioRemove'),
                        handler:function (widget, event) {
                            console.log("remeove %j", me.contextRecordData);
                            Ext.MessageBox.confirm(STRINGS.get('confirmDeletePortfolio'),
                                STRINGS.get('likeDeletePortfolio') +" "+ me.contextRecordData.name + " ?", function (choice) {
                                    if (choice == 'yes') {
                                        me.psService.sendCommand('DELETE_PORTFOLIO', {portfolio_id:me.contextRecordData.portfolio_id}, {one:true, decode:true, handler:function(data){
                                            if (CONTROLLER.alert("DELETE_PORTFOLIO", data)) {
                                                me.portfoliosProcess([me.contextRecordData], 3);
                                            }
                                        }});
                                    }
                                });


                        }

                    }),
                    Ext.create('Ext.Action', {
                        iconCls:'icon_edit',
                        text:STRINGS.get('update'),
                        handler:function (widget, event) {
                            WINDOWSMNG.createOneWindow('top.view.portfolio.portfolioForm', {manager: me,  record:me.contextRecordData});
                        }

                    }),
                    '-',
                    Ext.create('Ext.Action', {
                        iconCls:'icon-portfolio',
                        text:STRINGS.get('portfolioContent'),
                        handler:function (widget, event) {
                            WINDOWSMNG.createOneWindow('top.view.portfolio.portfolioContent', {manager: me,  record:me.contextRecordData});
                        }
                    }),
                    '-',
                        me.shareAction,
                        me.stopShareAction,
                    '-',
                    Ext.create('Ext.Action', {
                        iconCls:'icon-portfolio',
                        text:STRINGS.get('Portfolio Charts'),
                        handler:function (widget, event) {
                            WINDOWSMNG.createOneWindow('top.view.portfolio.portfolioCharts', {portfolio_id:me.contextRecordData.portfolio_id,  record:me.contextRecordData});
                        }

                    }),
                    Ext.create('Ext.Action', {
                        iconCls:'icon-portfolio',
                        text:STRINGS.get('currencyExposure'),
                        handler:function (widget, event) {
                            WINDOWSMNG.createOneWindow('top.view.portfolio.portfolioCurrencyExposure', {portfolio_id:me.contextRecordData.portfolio_id,  record:me.contextRecordData});
                        }

                    }),
                    Ext.create('Ext.Action', {
                        iconCls:'icon-portfolio',
                        text:STRINGS.get('largestHoldings'),
                        handler:function (widget, event) {
                            WINDOWSMNG.createOneWindow('top.view.portfolio.portfolioLargestHoldings', {portfolio_id:me.contextRecordData.portfolio_id,  record:me.contextRecordData});
                        }
                    }),
                    Ext.create('Ext.Action', {
                        iconCls:'icon-portfolio',
                        text:STRINGS.get('sectorChart'),
                        handler:function (widget, event) {
                            WINDOWSMNG.createOneWindow('top.view.portfolio.portfolioSectorChart', {portfolio_id:me.contextRecordData.portfolio_id,  record:me.contextRecordData});
                        }
                    }),
                    Ext.create('Ext.Action', {
                        iconCls:'icon-portfolio',
                        text:STRINGS.get('Perfomance Chart'),
                        handler:function (widget, event) {
                            WINDOWSMNG.createOneWindow('top.view.portfolio.perfomanceChart', {portfolio_id:me.contextRecordData.portfolio_id,  record:me.contextRecordData.data});
                        }
                    }),


                    Ext.create('Ext.Action', {
                        iconCls:'icon-portfolio',
                        text:STRINGS.get('portfolioRegion'),
                        handler:function (widget, event) {
                            WINDOWSMNG.createOneWindow('top.view.portfolio.portfolioRegionChart', {portfolio_id:me.contextRecordData.portfolio_id,  record:me.contextRecordData.data});
                        }

                    })



                ],

            });
        } else {
            var isShared = me.contextRecordData.share > 0;
                me.shareAction.setHidden(isShared);
                me.stopShareAction.setHidden(!isShared);
        }
        me.gridContextMenu.showAt(e.getXY());

    },

    editPortfolio : function(view, td, cellIndex, record, tr, rowIndex, e, Opts){
        var me = this;
        WINDOWSMNG.createOneWindow('top.view.portfolio.portfolioForm', {manager: me,  record:record.data});
    },

    fillCombo:function(combo, data, defValue){

        combo.store.loadData(data);
        if (defValue){
            combo.setValue(defValue);
        }
        Ext.defer( function(){
            combo.unsetActiveError();
        }, 50);
    },

    loadCombo:function(req, combo, defValue){
        var me = this;
        WINDOWSMNG.serverService.sendCommand(req.command, req.params, {one:true, decode:true, handler:function(data){
            if(!me.closing){
                me.fillCombo(combo, data, defValue);
            }
        }});
    },

    selectAccountHandler: function(combo, records, eOpts){
        combo.triggerEl.elements[0].addCls('x-form-clear-trigger');
        if (records.length > 0)
            this.applyGridFilter(records[0].data);
    },

    specialkeyAccountHandler: function(field, e) {
        var me = this,
            searchCombo = me.lookupReference('account') ;
        // e.HOME, e.END, e.PAGE_UP, e.PAGE_DOWN,
        // e.TAB, e.ESC, arrow keys: e.LEFT, e.RIGHT, e.UP, e.DOWN
        if (e.getKey() == e.ENTER) {
            if (searchCombo.store.data.length > 0) {
                var val = searchCombo.getValue();
                var findRecord = searchCombo.store.findRecord("Name", val);
                if (findRecord)
                    me.applyGridFilter(findRecord.data);
            }
        }
    },

    beforequeryHandler: function(queryPlan){
        var combo = queryPlan.combo;
        if (combo.triggerEl.elements[0].hasCls('x-form-clear-trigger')){
            combo.triggerEl.elements[0].removeCls('x-form-clear-trigger');
            combo.clearValue();
            this.grid.store.clearFilter();
            return false;
        } else {
            var store = combo.store;
            store.clearFilter();
            store.filter({
                property: 'Name',
                anyMatch: true,
                value   : combo.getValue()
            });
            return true;
        }
    },


    applyGridFilter: function(account) {
        var store = this.grid.store;
        store.clearFilter();
        store.filter({
            property: 'User',
            anyMatch: true,
            value   : account.Name || account
        });
        /* var trg = account.Name || account;
         store.filterBy(function(rec, id) {
         return rec.get('Name').indexOf(trg) >= 0;
         });*/
    },

    showTreeContextMenu: function(tree, record, item, index, event) {
        event.stopEvent();
        this.treeContextRecordData = record;
        var cantRemove = record.parentNode ==  this.tree.getRootNode();
        // if (record.data.Type <= 1 || (record.data.Type == 2 && record.data.ComponentId)) {
        var showAllMenu  = true;//record.data.Type <= 1 || (record.data.Type == 2 && record.data.ComponentId);
        this.treeContextMenu.items.items[0].setVisible(showAllMenu);
        this.treeContextMenu.items.items[1].setVisible(showAllMenu);
        this.treeContextMenu.items.items[2].setDisabled(cantRemove);
        this.treeContextMenu.showAt(event.getXY());
        // }
        return false;
    },

    beforeItemCollapse: function(item, record ){
        if (record.isExpandingOrCollapsing) {
            record.isExpandingOrCollapsing = false;
        }
    },

    selectGridRow :	function (view, record, index, eOpts) {
        console.log("row changed %j", record);
        WINDOWSMNG.fireEvent('portfolios_row_change', {record:record.data});//, this.winid)
    },

    portfolioChanged: function(data, oper) {
        this.portfoliosProcess(data, oper);
    },

    sharedPortfoliosProcess: function() {
      var me = this,
          useShared = me.lookupReference('useShared').getValue();
      if (useShared) {

          me.psService.sendCommand('SHARED_PORTFOLIOS', {}, function(data) {
              if (CONTROLLER.alert('SHARED_PORTFOLIOS', data)) {
                  if (me.lastUseShared && me.sharedPortfolios &&  Array.isArray(me.sharedPortfolios) && me.sharedPortfolios.length > 0) {
                      me.portfoliosProcess(me.sharedPortfolios, 3);
                  }
                  me.sharedPortfolios = data.filter(function(d){ return d.content_access > 0});
                  me.portfoliosProcess(me.sharedPortfolios, 1);
              }
          });
      } else {
          if (me.sharedPortfolios &&  Array.isArray(me.sharedPortfolios) && me.sharedPortfolios.length > 0) {
              me.portfoliosProcess(me.sharedPortfolios, 3);
          }
      }
        me.lastUseShared = useShared;
    },

    removeNodeFromParent : function(parentId, portfolioId){

    },

    findNodesByFieldValue: function(node, field, value){

        function find(node) {
            var allNodes = [];

                console.log(value+' '+node.data.name +' '+node.data[field]);
                if (node.data[field] == value) {
                    allNodes.push(node);
                }

                node.eachChild(function(n) {
                    console.log('child' + n.data.name +' '+n.data[field]);
                    allNodes = allNodes.concat(find(n));
                });

            return allNodes;
        };
        return find(node);
    },

    onCloseFunc:function () {
        var me = this;
        me.closing = true;

        if (me.dsPortfolios){
            me.dsPortfolios.remove(me.dsPortfoliosConfig);
        }
        Ext.each(me.subComponents, function(s){
            s.subscriber.remove(s.config);
        })
        me.subComponents = [];
        me.gridData= [];
            delete me.innerNodes;
            if (me.view.getActiveTab() == me.reqSubTab) {
                me.unprepareRequestsGrid();
            }
        me.destroy();
    },
    updateCurrentPortfolio: function(changes) {
        var me = this;
        if (me.contextRecordData ) {
            changes.portfolio_id = me.contextRecordData.portfolio_id;
            me.psService.sendCommand('UPDATE_PORTFOLIO', changes, {
                one: true, decode: true, handler: function (data, qid, res) {
                    if (CONTROLLER.alert('Update portfolio '+me.contextRecordData.name, data)) {
                        me.portfolioChanged(data, 2);
                    }
                }
            });
        }
    },

    onTabChange: function( tabPanel , newCard , oldCard , eOpts ) {
        var me = this;
        if (newCard == this.reqSubTab) {
            this.prepareRequestsGrid();
        } else if (newCard == this.subscriptionsTab) {
            me.updateGridSubscribtion();
        } else if (newCard == this.subscribersTab) {
            me.updateGridSubscribers();
        } else if (newCard == this.portfolioTab) {
            me.sharedPortfoliosProcess();
        }
      /*  if (newCard != this.reqSubTab) {
            this.unprepareRequestsGrid();
        }*/
    },
//////////////////////////////////////////
//    Tab 2
//////////////////////////////////////////
    prepareRequestsGrid: function() {
       var me = this;
       me.reqGrid = me.reqSubTab.items.items[0];
       DB.getParam("portfolio_requests").then( function (doc) {
            if (doc){
                var ar = doc.value;
                me.psService.messagesTypes1.forEach(function(m) {
                    var temp = ar.find( function(a) { return a.portfolio_id ==  m.portfolio_id});
                    if (temp) {
                        temp = m;
                    } else {
                        ar.push(m);
                    }
                })
                me.reqGrid.store.loadData(ar);
                if (me.psService.messagesTypes1.length) {
                    DB.setParam("portfolio_requests", ar);
                }
            } else {
                ar = me.psService.messagesTypes1;
                me.reqGrid.store.loadData(ar);

            }
           if (me.psService.messagesTypes1.length) {
               DB.setParam("portfolio_requests", ar);
           }
        });

    },
    unprepareRequestsGrid: function() {
        var me = this;
        me.psService.un('message_type_1', me.onMessage1, me);
        me.message_type_1Set = false;
    },
    updateGridSubscribers: function() {
        var me = this,
            gs = me.lookupReference('gridSubscribers');
        if (gs) {
            me.psService.sendCommand('PORTFOLIO_CONTENT_SHARES', {}, function(data) {
                if (Array.isArray(data)) {
                    me.ownSharedPortfolios = data;
                    data.forEach(function(d) {
                        me.clearPortfolioRequestsDB(d);
                    });
                } else {
                    me.ownSharedPortfolios = [];
                }
                gs.store.loadData(me.ownSharedPortfolios);
            });
        }
    },
    updateGridSubscribtion: function() {
        var me = this, shared;
        me.psService.sendCommand('SHARED_PORTFOLIOS', {}, function(data) {
            if (Array.isArray(data)) {
                me.sharedPortfolios = data;
            } else {
                me.sharedPortfolios = [];
            }
            var gs = me.lookupReference('gridSubscribtion');
            if (gs) {
                shared = me.sharedPortfolios.filter(function(g){
                    return g.content_access > 0;
                });
                gs.store.loadData(shared);
            }
            var pl = me.lookupReference('sharedPortfoliosList');
            if (pl) {
                var d = me.sharedPortfolios.filter(function(g){
                    return g.content_access == 0;
                });
                pl.store.loadData(d);
            }
        });
    },



    onMessage1: function(data) {
        if(Array.isArray(data) && data.length > 0 && data[0].hasOwnProperty('content_acess')) {
            this.updateGridSubscribtion();
            if (this.view.activeTab.config.title == this.portfolioTab.config.title && this.lookupReference('useShared').getValue()) {
                this.sharedPortfoliosProcess();
            }
        } else {
            this.prepareRequestsGrid();
        }
    },

    requestShareHandler : function(combo, record, eOpts) {
        var me = this;
        Ext.MessageBox.prompt(' Request Portfolio: '+ record.data.name , STRINGS.get('shareInvitationLabel'),
            function (btn, text) {
            if (btn == 'ok') {
                me.psService.sendCommand('SHARE_PORTFOLIO_REQUEST', {portfolio_id:record.data.portfolio_id,
                    TEXT: text}, function(rez) {
                    if (Array.isArray(rez)) {
                        //Ext.MessageBox.show({msg:rez[0].text});
                        CONTROLLER.showNotification('' ,'SHARE_PORTFOLIO_REQUEST', rez[0].text,  5000);
                    } else {
                        me.errorMsg(rez);
                    }
                    combo.clearValue();
                });
            } else {
                combo.clearValue();
            }
        }, me, true, Ext.String.format(STRINGS.get('shareInvitation'),record.data.user, window.user_login))
    },

    declineRequest: function(view, r, c, obj, e, record) {
        var me = this;
        me.shareAnswer(record, 0);
    },

    acceptRequest: function(view, r, c, obj, e, record) {
        var me = this;
        me.shareAnswer(record, 1);
    },

    shareAnswer: function(record, share) {
        var me = this;
        me.psService.sendCommand('SHARE_PORTFOLIO_CONTENT',
            {PORTFOLIO_ID: record.data.portfolio_id, SHARE_USER: record.data.from,  SHARE: share},function(rez) {
                if (Array.isArray(rez)) {
                    var ind = me.reqGrid.store.indexOf(record);
                    if (ind >= 0) {
                        me.reqGrid.store.removeAt(ind);
                        DB.setParam("portfolio_requests", me.reqGrid.store.getData().items);
                    }
                    me.psService.sendCommand('FRIENDS',  {} , function(friends) {
                        var fr = null;
                        if (Array.isArray(friends)) {
                            fr = friends.find(function (f) {
                                return f.name == record.data.from;
                            });
                        }
                        if(!fr) {
                            me.psService.sendCommand('ADD_FRIEND', {NAME: record.data.from} , function() {});
                        }
                    });
                } else {
                    me.errorMsg(rez);
                }

            });
    },

    clearPortfolioRequestsDB: function(rec) {
        var me = this;
        DB.getParam("portfolio_requests").then( function (doc) {
            if (doc && doc.value) {
                var recs = doc.value.filter(function (d) {
                    return rec[0].portfolio_id == d.portfolio_id
                })
                if (recs && recs.length > 0) {
                    recs.forEach( function(r) {
                        var ind = doc.value.indexOf(r);
                        if (ind >= 0) {
                            doc.value.splice(ind, 1);
                        }
                        DB.setParam("portfolio_requests", doc.value);

                    });
                }
            }
            me.psService.messagesTypes1 = doc.value;
        });
    },

    stopShare: function(view, r, c, obj, e, record) {
        var me = this;
       // me.psService.sendCommand('
        //Ext.MessageBox.show({title:'NOT IMPLEMENTED', msg:'for sending SHARE_PORTFOLIO_CONTENT need know user. We know share number from PORTFOLIOS'});
        me.psService.sendCommand('SHARE_PORTFOLIO_CONTENT',
            {PORTFOLIO_ID: record.data.portfolio_id, SHARE_USER: record.data.user,  SHARE: 0},function(rez) {
                if (Array.isArray(rez)) {
                    me.updateGridSubscribers();
                    me.clearPortfolioRequestsDB(rez);
                } else {
                    me.errorMsg (rez);
                }

            });
    },

    stopSubscription: function(view, r, c, obj, e, record) {
       /* var me = this;
        me.psService.sendCommand('SHARE_PORTFOLIO_CONTENT',
            {PORTFOLIO_ID: record.data.portfolio_id, SHARE_USER: window.user_login,  SHARE: 0},function(rez) {
                if (Array.isArray(rez)) {
                    var ind = me.reqGrid.store.indexOf(record);
                    if (ind >= 0) {
                        me.reqGrid.store.removeAt(ind);
                        DB.setParam("portfolio_requests", me.reqGrid.store.getData().items);
                    }
                } else {
                    me.errorMsg (rez);
                }

            });*/
    },
    errorMsg : function(msg, title) {
        var xml = $.parseXML(msg);
        if (xml.documentElement.attributes.msg) {
            msg = xml.documentElement.attributes.msg.value;
        } else  if (xml.documentElement.attributes.text) {
            msg = xml.documentElement.attributes.text.value;
        }

            Ext.MessageBox.show({
            title: title || 'ERROR',
            msg: msg,
            buttons: Ext.MessageBox.OK,
            icon: Ext.MessageBox.ERROR
        });
    }


});