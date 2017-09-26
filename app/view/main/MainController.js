/**
 * This class is the controller for the main view for the application. It is specified as
 * the "controller" of the Main view class.
 *
 * TODO - Replace this content of this view to suite the needs of your application.
 */
Ext.define('top.view.main.MainController', {
    extend: 'Ext.app.ViewController',

    alias: 'controller.main',

    requires: [
        'Ext.button.Button',
        'Ext.menu.Menu',
        'Ext.util.Cookies',
        'top.view.tools.FixLog'
    ],

    showMarketGrid: function(){
        WINDOWSMNG.createWindow('top.view.marketgrid.MarketGrid', {isWindowed:true});
    },
    showStaticOrder : function () {
        WINDOWSMNG.createWindow('top.view.order.staticOrderWin',{isDynamic: true, record: WINDOWSMNG.currentRecord}, true);
    },
    showOptionWindow: function(){
        WINDOWSMNG.createWindow('top.view.option.Option', {isWindowed:true});
    },
    showIntradayChart: function(){
        WINDOWSMNG.createWindow('top.view.intradaychart.IntradayChart', {isWindowed:true, record: WINDOWSMNG.currentRecord});

    },
    showHistoryChart: function(){
        WINDOWSMNG.createWindow('top.view.historychart.HistoryChart', {isWindowed:true, record: WINDOWSMNG.currentRecord});

    },
    showNews: function(){
        WINDOWSMNG.createWindow('top.view.news.News', {isWindowed:true});
    },
    showForex : function () {
        WINDOWSMNG.createWindow('top.view.forex.ForexWin', null, true);
    },
    showForexOne : function () {
        WINDOWSMNG.createWindow('top.view.forex.ForexOneWin', null, true);
    },
    showPortfolio : function () {
        WINDOWSMNG.createWindow('top.view.portfolio.portfolioManager', null, true);
    },
    showPortfolioContent : function () {
        WINDOWSMNG.createWindow('top.view.portfolio.portfolioContent',null, true);
    },
    logoutHandler: function () {
        //me.windowsMng.workspaceClose();
     //   Ext.util.Cookies.clear("user_name");
        Ext.util.Cookies.clear("user_login");
        localStorage.removeItem('user-token');
        CONTROLLER.fix.logoutSession();
        window.location.reload();
    },
    showTransactions:function(){
        WINDOWSMNG.createWindow('top.view.transactions.transactions', {});
    },
    showLogWin:function(){
        WINDOWSMNG.createWindow('top.view.tools.FixLog', {});
    },
    init: function() {


        var me = this,
            tabs = me.lookupReference('screenTabs'),
            selScreenTab,
            tabMenu = new Ext.menu.Menu({
                margin: '0 0 10 0',
                floating: true,
                items: [
                    {
                        iconCls: 'icon_update',
                        text: STRINGS.get('rename'),
                        handler: function (widget, event) {
                            var oldName = Ext.getCmp(selScreenTab.id).getText();
                            Ext.MessageBox.prompt(STRINGS.get('rename') + "'" + oldName + "'", STRINGS.get('enterScreenName'), function (btn, text) {
                                if (btn == 'ok') {
                                    for (var j = 0; j < WINDOWSMNG.screens.length; j++) {
                                        if (WINDOWSMNG.screens[j].name == oldName) {
                                            WINDOWSMNG.screens[j].name = text;
                                            Ext.getCmp(selScreenTab.id).setText(text);
                                            break;
                                        }
                                    }
                                }
                            });


                        }
                    },
                    {
                        iconCls: 'icon_delete',
                        text: STRINGS.get('delete'),
                        handler: function (widget, event) {
                            var nm = Ext.getCmp(selScreenTab.id).getText();
                            Ext.MessageBox.confirm('Confirm Delete Screen', "Would you like to delete screen'" + nm + "'?", function (choice) {
                                if (choice == 'yes') {
                                    Ext.getCmp('screen-tabs').removeTab(Ext.getCmp(selScreenTab.id));
                                    var newScreenIndex = WINDOWSMNG.removeScreenByName(nm);
                                    if (newScreenIndex >= 0) {
                                        tabs.clickTab(newScreenIndex);
                                    }
                                }
                            });

                        }
                    }
                ]
            });


        function addTabContextMenu(nmidn) {
            var nmid = nmidn;
            if (!Ext.get(nmid)) {
                setTimeout(function () {
                    addTabContextMenu(nmid);
                }, 1000)
            } else {
                Ext.get(nmid).on("contextmenu", function (e, t) {
                    e.stopEvent();
                    selScreenTab = this;
                    tabMenu.showBy(t);
                    return false;
                })
            }
        }

        function addTab(screen, isSelectedScreen) {
            var nmid = "screen_" + screen.name.replace(" ", "-") + Ext.id();
            var obj = {
                text: screen.name,
                xtype: 'button',
                id: nmid,
                toggleGroup: 'tabs',
                enableToogle: true,
                pressed: isSelectedScreen,
                handler: function (btn, eOpts) {
                    btn.pressed = true;
                    WINDOWSMNG.setScreenByName(btn.text);

                }
            }
            tabs.addTab(obj);
            addTabContextMenu(nmid);
        }

        function populateScreeenTabs() {
            tabs.setWorkspace(WINDOWSMNG.workspace);
            tabs.removeTabs()
            Ext.each(WINDOWSMNG.screens, function (screen, i) {
                addTab(screen, i == 0)
            })
            WINDOWSMNG.setScreen(0);
        }

        function populateWorkspaceMenu() {
            tabs.setWorkspaceMenu(WINDOWSMNG.workspacesMenu.items);
        }

        function checkModif(nm) {
            var m = 1;
            do
            {
                var isOrig = true;
                for (var j = 0; j < WINDOWSMNG.screens.length; j++) {
                    if (WINDOWSMNG.screens[j].name == nm) {
                        nm += m++;
                        isOrig = false;
                        break;
                    }
                }
            } while (!isOrig)
            return nm;
        }

        Ext.getBody().el.on('mousewheel', function (evt) {
            evt.cancelBubble = true;
            if (evt.stopPropagation) evt.stopPropagation();
        }, false);
        Ext.getBody().on("contextmenu", Ext.emptyFn, null, {preventDefault: true});
        populateWorkspaceMenu();
        WINDOWSMNG.on('workspace_changed', populateScreeenTabs, this);
        WINDOWSMNG.on('workspaces_changed', populateWorkspaceMenu, this);
        /*  this.windowsMng.on('screen_layout_change', function (layoutType) {
         var layoutTypes = Ext.getCmp('layoutTypes');
         for (var j = 0; j < layoutTypes.items.length; j++) {
         var itm = layoutTypes.items.getAt(j);
         itm.setChecked(itm.value == layoutType);
         }

         }, this);*/


        populateScreeenTabs();
        tabs.addBtn.on('click', function () {
            var scr = {name: checkModif('New Screen'), windows: []};
            WINDOWSMNG.screens.push(scr);
            addTab(scr);
        });


        setTimeout(function () {
            console.log('$$$+++++++++++++++++');
            new Ext.dd.DropTarget(Ext.getCmp('centerRegion').getEl(),
                {
                    ddGroup: "GridDD",
                    notifyEnter: function (ddSource, e, data) {
                        console.log('DropTarget notifyEnter');
                        if (ddSource.ddGroup === "GridDD") {
                            return 'x-dd-drop-remove';
                        } else if (ddSource.ddGroup === "forexDD") {
                            return Ext.dd.DropZone.prototype.dropAllowed;
                        }

                    },
                    notifyOver: function (dd, e, data) {
                        //dd.dragText ="remove {0}";
                        console.log('DropTarget notifyOver');
                        if (dd.ddGroup === "GridDD") {
                            return 'x-dd-drop-remove';
                        } else if (dd.ddGroup === "forexDD") {
                            return Ext.dd.DropZone.prototype.dropAllowed;
                        }
                        return 'x-dd-drop-remove';
                    },
                    notifyDrop: function (dd, e, data) {
                        if (dd.ddGroup === "GridDD") {
                            if (data.records && data.records.length > 0) {
                                me.fireEvent('dragOut', data.records, dd.view);
                                return true;
                            }
                        } else if (dd.ddGroup === "forexDD") {
                            Ext.defer( function() {
                                WINDOWSMNG.createWindow('top.view.forex.ForexOneWin',
                                    {record:dd.dragData.draggedRecord, config: {x: dd.lastPageX,
                                         y:dd.lastPageY-32, width: dd.dragData.clientWidth,
                                        height :dd.dragData.clientHeight+12 }});
                            }, 10);
                            return true;
                        }
                        return false;
                    }//,


                });



             new Ext.dd.DropZone(Ext.getCmp('centerRegion').getEl(), {
                // If the mouse is over a grid row, return that node. This is
                // provided as the "target" parameter in all "onNodeXXXX" node event handling functions
                 ddGroup: 'forexDD',
                 getTargetFromEvent: function(e) {
               //      return e.getTarget('.hospital-target');
                 },

                 onNodeEnter : function(target, dd, e, data){
                     console.log('DropZone onNodeEnter');
                 },

                 onNodeOut : function(target, dd, e, data){
                 },

                 onNodeOver : function(target, dd, e, data){
                     var proto = Ext.dd.DropZone.prototype;
                     console.log('DropZone onNodeOver');
                     return proto.dropAllowed ;
                 },

                 onNodeDrop : function(target, dd, e, data){
                     console.log('DropZone onNodeDrop');
                }
            });
 //           Ext.getCmp('centerRegion').dropZone = ddd2;


        }, 1000)
    },

renderHandler:function() {
    console.log('$$$+++++++++++++++++enderHandler');
}



});
