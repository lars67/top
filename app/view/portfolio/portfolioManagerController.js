Ext.define('top.view.portfolio.portfolioManagerController', {
    extend: 'Ext.app.ViewController',
    requires:['top.service.DataSubscriber', 'top.service.PSService', 'top.view.portfolio.portfolioForm',
        'top.view.portfolio.portfolioContent','top.view.portfolio.portfolioCurrencyExposure'],
    alias: 'controller.portfoliomanager',
    closing : false,
    subComponents : [],
    typePortfolios : ["Trade", "Summation"],
    gridData : [],
    sharedPortfolios: [],

    /*
     CreateTime: "2016-02-02T07:18:51Z"
     CreatedBy: "lars"
     Currency: "DKK"
     CurrencyId: "208"
     MPB: "0"
     MaxDelta: "0"
     ModifyTime: "2016-02-02T08:01:53Z"
     Name: "TEST3"
     PKID: "1"
     Type: "1"
     User: "lars"
     UserId: "1118"
     */

    fields: ["name",  "currency", "portfolio_type", "share", "portfolio_id", "user"],
    defaultColumns:["name", "portfolio_type", "currency", "user"],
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
                view = this.getView(),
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

        contr.grid = this.view.down('gridpanel');
        contr.tree = this.view.down('treepanel');
        contr.psService = CONTROLLER.getPSService();
        contr.psService.init( function() {
            contr.loadPrortfolios.call(contr);

        });
        //<row position_id="14" type="1" contract="MSFT" currency="USD" position="10" contracts="10" invested="900.000" fee="2.000" invested_pc="900.000" fee_pc="2.000" theo_price="65.790" delta="1.000" gamma="0.000" vega="0.000" speed="0.000" charm="0.000" color="0.000" theta="0.000" marketPrice="65.790" marketValue="657.900" marketValue_pc="657.900" result="-244.100" result_pc="-244.100" basePrice="65.790"/><row position_id="15" type="10" currency="USD" invested="-2700.000"/><row position_id="19" type="1" contract="DANSKE.CO" currency="DKK" position="20" contracts="20" invested="6000.000" fee="4.000" invested_pc="862.800" fee_pc="4.000" theo_price="239.700" delta="1.000" gamma="0.000" vega="0.000" speed="0.000" charm="0.000" color="0.000" theta="0.000" marketPrice="239.700" marketValue="4794.000" marketValue_pc="33337.969" result="-1210.000" result_pc="32471.169" basePrice="239.700"/><row position_id="20" type="10" currency="DKK" invested="-6000.000"/>
        contr.grid.setLoading(true);
     //   contr.tree.setLoading(true);
      //$TV  contr.loadCombo({command:'DEPENDENT_USERS', params:{}}, contr.lookupReference('account'));
    },

    loadPrortfolios: function() {
        var me = this;
        me.psService.sendCommand('PORTFOLIOS', {}, {handler: function(data) {
            console.log('portfolios '+ JSON.stringify(data));
            me.grid.setLoading(false);
            if (typeof data === 'string') {
                me.gridData = [];
            } else {
                me.gridData = data;
                //me.prepareData.call(me);
                me.portfoliosProcess(data);
            }
        }});
    },
    prepareData:function(){
        var me = this;
       /* me.portfoliosProcessBinded = me.portfoliosProcess.bind(me);
        me.dsPortfoliosConfig = {
            load: 'LOAD_PORTFOLIOS',
            loadParams : {Client:"ALLFRIENDS"},
            loadCallback : function(data) {
                // if (data && data.length > 0){
                me.portfoliosProcessBinded(data);
                // }
            },
            subscribe : 'SUBSCRIBE_TO_PORTFOLIOS',
            subscribeParams: {Client:"ALLFRIENDS"},
            subscribeCallback : function(data, oper) {
                if (data && data.length > 0){
                    me.portfoliosProcessBinded(data, oper);
                }
            },
            unsubscribe: 'UNSUBSCRIBE_FROM_PORTFOLIOS'
        };*/
       // me.dsPortfolios = Ext.create('top.service.DataSubscriber');
       // me.dsPortfolios.subscribe(me.dsPortfoliosConfig, {});
    },

    prepareGrid: function() {
        var me = this,
            grid = me.getView().items[0],
           //$TV dataHolder = top.app.getController("Main").dataHolder,
            tree = me.getView().items[1],
            tempColumns = [];
        grid.columns = [];
        me.innerNodes = {};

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
                    return val || me.psService.ps.login;
                };
            } else if(me.fields[j] == "portfolio_type"){
                col.renderer = function typeRenderer(val, meta, rec) {
                    var ind = parseInt(val)-1;
                    return ind >= 0 ? me.typePortfolios[ind] : '';
                };
            } else if(me.fields[j] == "currency"){
                col.text = 'Forex';
                col.renderer = function currencyRenderer(val, meta, rec) {
                   return Ext.String.format('<span style="background:url(Images/Flags/16x16/{1}.png) left center no-repeat;padding-left: 18px;color:black">{0}</span>', val,
                        me.psService.getCountryByCurrency(rec.data.currency).replace(" ", "-"));

                }

            } else if(me.fields[j] == "name"){
                //col.flex = 1;
                col.renderer = function nameRenderer(val, meta, rec) {
                    if (rec.data.portfolio_type == 1) {
                        meta.css =  'portfolio-position portfolio-row-icon';
                    } else {
                        meta.css = 'portfolio-summation portfolio-row-icon';
                    }
                    return val;//Ext.String.format('<span style="background:url(Images/Flags/16x16/{1}.png) left center no-repeat;padding-left: 18px;color:black">{0}</span>', val, rec.data.CountryName.replace(" ", "-"));
                };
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
                    disabled:true,
                   handler:function (widget, event) {
                        WINDOWSMNG.createOneWindow('top.view.portfolio.portfolioContent', {manager: me,  record:me.treeContextRecordData.data});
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
                    text:STRINGS.get('currencyExposure'),
                    handler:function (widget, event) {
                        WINDOWSMNG.createOneWindow('top.view.portfolio.portfolioCurrencyExposure', {portfolio_id:me.treeContextRecordData.data.portfolio_id,  record:me.treeContextRecordData.data});
                    }

                }),
                Ext.create('Ext.Action', {
                    iconCls:'icon-portfolio',
                    text:STRINGS.get('largestHoldings'),
                    disabled:true,
                    handler:function (widget, event) {
                        WINDOWSMNG.createOneWindow('top.view.portfolio.portfolioLargestHoldings', {PKID:me.treeContextRecordData.data.PKID,  record:me.treeContextRecordData.data});
                    }

                }),
                Ext.create('Ext.Action', {
                    iconCls:'icon-portfolio',
                    text:STRINGS.get('sectorChart'),
                    disabled:true,
                    handler:function (widget, event) {
                        WINDOWSMNG.createOneWindow('top.view.portfolio.portfolioSectorChart', {PKID:me.treeContextRecordData.data.PKID,  record:me.treeContextRecordData.data});
                    }

                }),
                Ext.create('Ext.Action', {
                    iconCls:'icon-portfolio',
                    text:STRINGS.get('portfolioRegion'),
                    disabled:true,
                    handler:function (widget, event) {
                        WINDOWSMNG.createOneWindow('top.view.portfolio.portfolioRegionChart', {PKID:me.treeContextRecordData.data.PKID,  record:me.treeContextRecordData.data});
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
        if (me.closing){
            return;
        }
        if (oper) {
            if (oper == 1){
                me.grid.store.add(data);
                Ext.each(data, function(d){
                    me.subComponents.push(me.subscribeComponent(d));
                });
                if (data[0].portfolio_type == 2){
                    me.appendSummationToTree(data);
                }
            } else {
                var rec = me.grid.store.findRecord("portfolio_id", data[0].portfolio_id);
                if (rec) {
                    if (oper == 3){
                       //$TV me.unsubscribeComponent(rec);
                        me.grid.store.remove(rec);
                        me.removePrortfolioInTree(data[0], rec.data.portfolio_type == 2);//:me.removeSummationFromTree(data);
                    } else if (oper == 2){
                        me.grid.getView().refreshNode(rec);
                        me.updatePrortfolioInTree(data[0]);
                    }
                }
            }
        } else {
            me.grid.setLoading(false);
            me.lookupReference('top').setDisabled(false);
            me.gridData = data;
            if (me.grid.store){
                me.grid.store.loadData(data);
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
            if (!c.portfolio_type && c.type) {
                c.portfolio_type = c.type;
                delete c.type;
            }
            if (par) {
                if (c.portfolio_type == 1){
                    c.leaf = true;
                    c.hicon = null;
                }
                c.id =  Ext.id();
                c.iconCls = c.portfolio_type == 1 ? 'portfolio-position' : 'portfolio-summation';
                var cnode = par.appendChild(c);
               // if (c.portfolio_type==1){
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
            if (trg.data.portfolio_type == 1 ){
                trg = trg.parentNode;
            }
            console.log("PortfolioId:%s, ComponentId:%s", trg.data.portfolio_id, record.data.portfolio_id );
            var rid = record.data.portfolio_id;//isInnerDrag ? record.data.ComponentId : record.data.portfolio_id;
            var pid = trg.data.portfolio_id;//trg.data.ComponentId || trg.data.portfolio_id;//depth
            me.psService.sendCommand('ADD_PORTFOLIO_COMPONENT', {portfolio_id:pid, component_id: rid}, {one:true, decode:true, handler:function(data, qid, res){
                if (CONTROLLER.alert("ADD_PORTFOLIO_COMPONENT", data)) {
                    //add component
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
            if (d.portfolio_type == 2){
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


    removePortfolio: function(view,record,item,index, e){
        e.stopEvent();
        var me = view.ownerCt.ownerCt.controller;
        me.contextRecordData = record.data;
        if (!me.gridContextMenu){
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
                        disabled:true,
                        handler:function (widget, event) {
                            WINDOWSMNG.createOneWindow('top.view.portfolio.portfolioLargestHoldings', {portfolio_id:me.contextRecordData.portfolio_id,  record:me.contextRecordData});
                        }
                    }),
                    Ext.create('Ext.Action', {
                        iconCls:'icon-portfolio',
                        text:STRINGS.get('sectorChart'),
                        disabled:true,
                        handler:function (widget, event) {
                            WINDOWSMNG.createOneWindow('top.view.portfolio.portfolioSectorChart', {portfolio_id:me.contextRecordData.portfolio_id,  record:me.contextRecordData});
                        }
                    }),
                    Ext.create('Ext.Action', {
                        iconCls:'icon-portfolio',
                        text:STRINGS.get('portfolioRegion'),
                        disabled:true,
                        handler:function (widget, event) {
                            WINDOWSMNG.createOneWindow('top.view.portfolio.portfolioRegionChart', {portfolio_id:me.contextRecordData.portfolio_id,  record:me.contextRecordData.data});
                        }

                    })



                ],

            });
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
        console.log("%j", record);
        WINDOWSMNG.fireEvent('portfolios_row_change', {record:record.data});//, this.winid)
    },

    portfolioChanged: function(data, oper) {
        this.portfoliosProcess(data, oper);
    },

    sharedPortfoliosProcess: function() {
      var me = this,
          useShared = me.lookupReference('useShared').pressed;
      if (useShared) {
          me.psService.sendCommand('SHARED_PORTFOLIOS', {}, function(data) {
              if (CONTROLLER.alert('SHARED_PORTFOLIOS', data)) {
                  me.sharedPortfolios = data;
                  me.portfoliosProcess(data, 1);
              }
          });
      } else {
          if (me.sharedPortfolios &&  Array.isArray(me.sharedPortfolios) && me.sharedPortfolios.length > 0) {
              me.portfoliosProcess(me.sharedPortfolios, 3);
          }
      }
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
        me.gridData= [],
            delete me.innerNodes;
        me.destroy();
    }


});