Ext.define("top.view.news.NewsProviders", {
    extend: 'Ext.tree.Panel',
    requires: [
        'Ext.data.TreeStore',
        'top.view.news.editNewsProvider',
        'top.service.News',
        'top.model.GroupModel'
    ],
    mixins: {
        basewindow : 'top.mixins.BaseWindow'
    },
    useArrows: true,
    frame: true,
    hideHeaders: true,
    changedProviders: [],
    dockedItems: [{
        layout: {
            type: 'hbox',
            align:'middle'
        },
        dock: 'top',
        bodyCls:'x-window-default-mc',
        //stretch:true,
        items: [
            {
                border: 0,
                flex: 1,
                bodyCls:'x-window-default-mc',
                padding:'0 5',
                layout:{
                    type:'vbox',
                    //stretch:true,
                    padding: '0'
                },
                items:[
                    {
                        xtype:'displayfield',
                        fieldLabel:'',
                        labelWidth:0,
                        value:'News agencies',
                        fieldStyle: {
                            fontSize: '20px'
                        },
                        border:0,
                        width:'100%'
                    },
                    {
                        xtype:'displayfield',
                        fieldLabel:'',
                        labelWidth:0,
                        value:'Choose the sources',
                        border:0,
                        width:'100%'
                    }
                ]
            },
            {  xtype:'image',
                src:'resources/images/newspapers.png',
                width:50,
                height:47,
                padding: '5'

            }
        ]
    }],
    onShowWin:function () {
        var me = this;

    },

    renderCountryName: function(val, p, record) {
        if (record.data.depth == 1)
            return Ext.String.format('<b>{0}</b>', val);
        if (record.data.depth == 2)
            return Ext.String.format('<img src="'+CONTROLLER.resourcePath+'/Images/Flags/16x16/{0}.png" width="16" height="16">&nbsp;{1}', record.data.CountryName.replace(" ", "-"), record.data.CountryName);
        if (record.data.depth == 3)
            return  " <b>" + record.data.Symbol +"</b> " + (record.data.FullName!=record.data.Symbol ? record.data.FullName : '');
    },
    checkChild: function(node) {
        var me = this;
        function addToChanged(data, checked) {
            if (data.depth === 3) {
                //data.newState = checked;
                var ind = me.changedProviders.indexOf(data);
                if (ind < 0){
                    me.changedProviders.push(data);
                }
            }
        }
        var c = node.data.checked;
        addToChanged(node.data, c);
        for (var n in node.childNodes){
            var child = node.childNodes[n];

            addToChanged(child.data, c);
            child.set('checked',c);
            if (child.data.depth < 3) {
                this.checkChild(child);
            }
        }

    },
    handleCheckChange: function(node) {
        console.log('handleCheckChange %j', node)
        if (node.data.depth === 1){
            node.expand(true);
        }
        this.checkChild(node);
        this.applyBtn.setDisabled(false);

    },
    handleDblClick : function (view, rec, item, index, event) {
        console.log("click %j", rec.data);
        if (rec.data.depth === 3) {
            WINDOWSMNG.recreateOneWindow('top.view.news.editNewsProvider', {newsprovider:this, providerRecord:rec})
        }
    },

    handleItemContextMenu: function(view, rec, item, index, event) {
        var me = this;
        event.stopEvent();
        if (rec.data.depth === 3) {
            me.contextRecord = rec;
            me.treeContextMenu.showAt(event.getXY());
        }
        return false;
    },

    beforeItemCollapse: function(item, record ){
        if (record.isExpandingOrCollapsing) {
            record.isExpandingOrCollapsing = false;
        }
    },

    addTreeNodeParamerers: function(obj) {
        obj.leaf = true;
        obj.hicon = null;
        obj.iconCls = 'icon-stock';
        obj.id = top.tools.Util.getId('tr');
        obj.qtip = obj.Symbol + ' ' + obj.NewsSource;
        obj.checked = obj.Active;
    },

    initComponent: function () {
        var me = this,
            gid = 0;
        regions = [];
        me.changedProviders = [];

        this.mixins.basewindow.setWinConfig({
            iconCls:'icon-news',
            width:650,
            height:550,
            animCollapse:false,
            border:false,
            showLoading:false,
            needSnapshot:false,
            layoutable:false,
            layout:'fit',
            title:STRINGS.get('newsProvider')

        });

        me.setLoading(true);




        me.treeContextMenu = Ext.create('Ext.menu.Menu', {
            items:[
                Ext.create('Ext.Action', {
                    iconCls:'icon_delete',
                    text:STRINGS.get('delete'),
                    handler:function (widget, event) {
                        me.store.remove(me.contextRecord);
                        if (me.contextRecord.parentNode.childNodes.length<=1){
                            me.contextRecord.parentNode.parentNode.removeChild(me.contextRecord.parentNode);
                        }
                        me.news.deleteProvider(me.contextRecord);
                    }

                }),
                Ext.create('Ext.Action', {
                    iconCls:'icon_edit',
                    text:STRINGS.get('change'),
                    handler:function (widget, event) {
                        WINDOWSMNG.recreateOneWindow('top.view.news.editNewsProvider', {newsprovider:me, providerRecord:me.contextRecord})
                    }
                })
            ]

        })


        function getStr(key) {
            return STRINGS.get(key);
        }







        function fillTree() {

            var  providers = me.news.newsService.providers,
                regions = _.groupBy(providers, function (itm) {
                    return itm.Region;
                }),
                rezz = _.groupBy(providers, function (itm) {
                    return itm.CountryName;
                }),
                groups = [],
                count = 0,
                tree = {};

            _.keys(regions).forEach(function(k){
                tree[k] = {CountryCode:k, children:[], CountryName:k, id:  top.tools.Util.getId('tr')};
            });

            for (var p in rezz) {
                count = 0;
                for (var j = 0; j < rezz[p].length; j++) {
                    me.addTreeNodeParamerers(rezz[p][j]);
                    if (rezz[p][j].Active){
                        count++;
                    }
                }

                var actualCountry = {CountryCode:p, children:rezz[p], CountryName:rezz[p][0].CountryName, id:  top.tools.Util.getId('tr')};
                actualCountry.checked = count == rezz[p].length;
                tree[rezz[p][0].Region].children.push(actualCountry);
            }

            tree = _.toArray(tree);

            var store = Ext.create('Ext.data.TreeStore', {
                model:'top.model.GroupModel',
                root : 	 {
                    expanded: true,
                    children :tree
                },
                sorters: 'CountryName'
            });

            return store;
        }

        me.applyBtn = Ext.create({
            xtype: 'button',
            text: STRINGS.get('apply'),
            disabled: true,
            handler: function () {
                me.setLoading(true);
                var store = me.store;
                var recs = me.changedProviders;
                me.changedProviders = [];
                var added = [], removed = [];
                store.suspendEvents();
                for (var j = 0; j < recs.length; j++) {
                    var rec = recs[j];
                    // var newState = rec.newState;
                    if (rec.checked != rec.Active) {
                        if (rec.checked) {
                            added.push(rec);
                        } else {
                            removed.push(rec);
                        }
                    }
                }
                store.resumeEvents();
                if (added.length > 0 || removed.length > 0) {
                    me.news.applyProviders(added, removed);
                    me.setLoading(false);

                }
                me.up('window').close();


            }
        });
        me.bbar = [
            { xtype:'button',
                text:STRINGS.get('newProvider'),
                handler:function () {
                    WINDOWSMNG.recreateOneWindow('top.view.news.editNewsProvider', {newsprovider:me})
                    me.applyBtn.setDisabled(false);
                }
            },
            { xtype:'button',
                text:STRINGS.get('restoreProviders'),
                disabled:true,
                hidden:true,
                handler:function () {
                    me.setLoading(true);
                    isClear = true;
                    // grid.getStore().proxy.extraParams : {someParam : 'someValue'};
                    var store = me.down('grid').store;
                    present = [];
                    for (var j = 0; j < store.getCount(); j++) {
                        var r = store.getAt(j);
                        if (r.data.checked)
                            present.push(r.data.url);
                    }
                    store.load();
                }
            },

            {xtype:'tbfill'},
            me.applyBtn
        ];




        Ext.apply(this, {
            columns:[
                {
                    xtype:'treecolumn',
                    text:'',
                    flex:1,
                    sortable:false,
                    dataIndex:'CountryName',
                    renderer: me.renderCountryName
                }
            ],
            store:fillTree(),
            rootVisible: false,
            listeners: {
                scope: me,
                checkchange: me.handleCheckChange,
                itemcontextmenu: me.handleItemContextMenu,
                beforeitemclick:me.beforeItemCollapse,
                itemdblclick: me.handleDblClick
            }

        });

        this.callParent();

    },

    addProvider: function(providerObj, oldProvider){
        var  me = this,
            err = '',
            trg = me.news.newsService.findProvider(providerObj),
            oldProviderPar = {};
        if (oldProvider) {
                if(!trg || trg.NewsSource == oldProvider.data.NewsSource){
                    var rec  = me.store.findRecord( 'NewsSource', oldProvider.data.NewsSource);
                    me.store.beginUpdate();
                    Ext.each(top.service.News.providerFields, function(nm){
                        oldProviderPar[nm] = oldProvider.data[nm];
                        rec.set(nm, providerObj[nm]);
                        if (nm=='Active'){
                            var node = me.store.findNode('NewsSource', oldProvider.data.NewsSource);
                            if(node) {
                                node.set('checked', providerObj[nm]);
                            }

                        }

                    })

                    me.store.endUpdate();

                } else {
                    err = STRINGS.get('providerExist');
                }
        } else {
            if(trg){
                err = STRINGS.get('providerExist');
            } else {
                var regions = me.store.getRootNode().childNodes,
                    regionNode = _.find(regions, function(r){
                       return r.data.CountryName == providerObj.Region;
                    });
                    if (!regionNode) {
                        regionNode = _.find(regions, function (r) {
                            return r.data.CountryName == 'Other';
                        });
                    }
                    me.addTreeNodeParamerers(providerObj);
                    if (regionNode) {
                        var countries = regionNode.childNodes,
                        countryNode = _.find(countries, function (c) {
                            return c.data.CountryName == providerObj.CountryName;
                        });
                        if (countryNode) {
                            countryNode.appendChild(providerObj);
                        } else {
                            var newCountry = {CountryName:providerObj.CountryName,
                                id:  top.tools.Util.getId('tr'), checked: true};
                            var newCountryNode = regionNode.appendChild(newCountry);
                            newCountryNode.appendChild(providerObj);
                        }
                    }
            }
        }
        if(!err) {
            me.news.newsService.addProvider(providerObj, oldProvider ? oldProviderPar : null);
        }
        return err;
    }

});
