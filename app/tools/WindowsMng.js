Ext.define('top.tools.WindowsMng', {
    extend:'Ext.util.Observable',
    uses: [
        'Ext.util.MixedCollection',
        'Ext.window.Window'
    ],
    requires: [
        'Ext.menu.CheckItem',
        'top.view.BaseWindow',
        'top.service.FixWSClient'
    ],
    lastActiveWindow:null,
    currentScreen:null,
    currentRecord:null,
    useLocalStorage:true,

    constructor:function (config) {
        Ext.apply(this, config || {});
        var me = this;
        me.superclass.constructor.call(
            this
        );
        /***$$TEMP
         */

        this.workspaces = localStorage[this.wsname + '_workspaces'] ? JSON.parse(localStorage[this.wsname + '_workspaces']) : ["Default"];
        if (!(this.workspaces instanceof Array)) this.workspaces = ["Default"];
        this.workspace = localStorage[this.wsname + '_workspace'] || "Default";//[{name:'Screen1', windows:[]}];
        me.wsLoaded = true;
        this.init();
        return this;
    },


   fillMenuWorkspace: function(from){
        var me = this,
            workspaceSubmenu = {items:[
                {
                    text:STRINGS.get('remove'),
                    iconCls:'icon-workspace-delete',
                    scope:me,
                    handler:function (view, e) {
                        var item = view.up('menu').ownerCmp;//up('menu');
                        if (me.workspace == item.text) {
                            Ext.MessageBox.alert(STRINGS.get('notImplemented'), STRINGS.get('activeWSCantDelete'));
                            return;
                        }
                        var ind = me.workspaces.indexOf(item.text);
                        me.workspaces.splice(ind);
                        me.saveWorkspaces();
                        item.up("menu").remove(item);

                    }
                }

            ]
            },
            mitems = [
                {
                    text:STRINGS.get('addNew'),
                    iconCls:'icon-workspace-add',
                    handler:function (item, e, eopts) {
                        Ext.MessageBox.prompt(STRINGS.get('workspace'), STRINGS.get('enterNewWSName'), function (btn, text) {
                            if (btn == 'ok') {
                                if (!Ext.isEmpty(text)) {
                                    var m = {
                                        text:text,
                                        xtype:'menucheckitem',
                                        checked:false,
                                        group:'workspacesGroup',
                                        scope:me,
                                        checkHandler:me.workspaceHandler,
                                        menu:workspaceSubmenu
                                    };
                                    var menu = item.up('menu');
                                    var chkbox = menu.add(m);
                                    chkbox.setChecked(true);
                                    me.workspaces.push(text);
                                    me.saveWorkspaces();
                                } else {

                                }
                            }
                        });
                    }
                },
                {
                    text:STRINGS.get('save'),
                    iconCls:'icon-workspace-add',
                    handler:function (item, e, eopts) {
                        me.saveInLocalStorage.call(me);
                    }
                },
                {
                    text:STRINGS.get('saveAs'),
                    iconCls:'icon-workspaces',
                    handler:function (item, e, eopts) {
                        Ext.MessageBox.prompt(STRINGS.get('workspace'), STRINGS.get('enterNewWSName'), function (btn, text) {
                            if (btn == 'ok') {
                                if (!Ext.isEmpty(text)) {
                                    var m = {
                                        text:text,
                                        xtype:'menucheckitem',
                                        checked:false,
                                        group:'workspacesGroup',
                                        scope:me,
                                        checkHandler:me.workspaceHandler,
                                        menu:workspaceSubmenu
                                    };
                                    var menu = item.up('menu');
                                    var chkbox = menu.add(m);
                                    me.workspaces.push(text);
                                    me.saveInLocalStorage("top_" + user_login + "_"+ text +  "_screens");
                                    me.saveWorkspaces();
                                } else {

                                }
                            }
                        });

                    }

                },
                '-'

            ];
        for (var j = 0; j < this.workspaces.length; j++) {
            var m = {
                text:this.workspaces[j],
                xtype:'menucheckitem',
                checked:(this.workspaces[j] == this.workspace),
                group:'workspacesGroup',
                scope:me,
                menu:workspaceSubmenu,
                checkHandler:this.workspaceHandler//, scope:this}
            };
            mitems.push(m);
        }

        this.workspacesMenu = { items:mitems };
        if (from) {
            this.fireEvent('workspaces_changed', this.workspacesMenu);
        }
        this.loadWorkspace(from);
    },

    init:function(callbackInit){
        var me = this;
 /*       me.callbackInit = callbackInit;
        me.defaults =  Radarlite.app.getController("Main").defaults;

        me.ordersTrades = Ext.create('Radarlite.ordersTrades',{serverService:me.serverService, winManager:me});

        me.on('marketgrid_row_change', function (rowObj, id) {
            me.currentRecord = rowObj.record;
        }, this);*/



       // if (me.serverService.connected)
      //      me.ordersTrades.load();


        me.fillMenuWorkspace();

        window.addEventListener("beforeunload", function (event) {
           var snapshot, msg = STRINGS.get("workspaceAreModified") + " " + STRINGS.get("quitWithoutSaving");
            CONTROLLER.fireEvent('beforeunload');
            snapshot = me.getWSSnapshot();
            top.service.SymbolSector.save();
            me.saveInLocalStorage(null, snapshot);
            CONTROLLER.fix.closeAll();
            return null;
        });


    },


//------------------------------------------------------
// Event handler methods

    onWindowClose:function (win) {
        var me = this;
        if (me.currentScreen != null) {
            var ind = me.currentScreen.wins.indexOf(win);
            if (ind >= 0) {
                me.currentScreen.wins.splice(ind, 1);
                me.updateActiveWindow();
            }
        }
    },


//------------------------------------------------------
// Window management methods
//------------------------------------------------------


    createWindow:function (winType, params, anim) {
        var me = this;
        params = params || {};
        Ext.apply(params, {serverService:this.serverService, winManager:this});
        var params_config = params.config;
        delete params.config;
        var item = Ext.create(winType, params);
        var config = item.mixins.basewindow ? item.mixins.basewindow.getWinConfig({items:[item]}) : {items:[item]};
        Ext.apply(config, {constrain:true});
        var centerRegion = Ext.getCmp('centerRegion');
        var wcenter = centerRegion ? centerRegion.getWidth() : 300;
        var hcenter = centerRegion ? centerRegion.getHeight() : 200;
        if (params_config)
            Ext.apply(config, params_config);

        function bindWinItemEvents (win,item, eventName, hanlerName ){
            if (item.controller) {
                if (typeof item.controller[hanlerName] === 'function')
                    win.on(eventName, function(){
                        item.controller[hanlerName]();
                        return true;
                    }, item);
            } else {
                if (typeof item[hanlerName] === 'function')
                    win.on(eventName, function(){
                        item[hanlerName].call(item);
                        return true;
                    }, item);
            }
        }

        var win = me.openWindow(config, function (w) {
            bindWinItemEvents(w, item, 'show', 'onShowWin');
            bindWinItemEvents(w, item, 'beforehide', 'onHideWin');
            bindWinItemEvents(w, item, 'beforeclose', 'onCloseWin');
        });
        if (config.hasOwnProperty('showLoading') && config.showLoading) {
            if (item.controller) {
                item.setLoading();
            } else {
                if (item.setLoading) {
                    item.setLoading();
                } else {
                    item.getView().setLoading();
                }
            }
        }
        if (anim) {
            Ext.create('Ext.fx.Anim', {
                target: win,
                duration: 1000,
                from: anim.from,
                to: anim.to
            });
        }
        return win;
    },

    getWinItemType: function(win){
        if (win && win.items) {
            return win.items.items[0].$className;
        } else {
            return 'unknown';
        }
    },

    createOneWindow:function(winType, params){
        if (this.currentScreen && this.currentScreen.wins) {
            for (var j = 0; j < this.currentScreen.wins.length; j++)
                if (this.getWinItemType(this.currentScreen.wins[j]) == winType){
                    this.setActiveWindow(this.currentScreen.wins[j]);
                    return this.currentScreen.wins[j];
                }
        }
        return this.createWindow(winType, params);
    },

    recreateOneWindow:function(winType, params){
        if (this.currentScreen  && this.currentScreen.wins) {
            for (var j = 0; j < this.currentScreen.wins.length; j++)
                if (this.getWinItemType(this.currentScreen.wins[j]) == winType){
                    this.currentScreen.wins[j].close();
                    delete this.currentScreen.wins[j];
                    break;
                }
        }
        return this.createWindow(winType, params);
    },

    setScreenByName:function (nm) {
        for (var j = 0; j < this.screens.length; j++) {
            if (this.screens[j].name == nm) {
                this.setScreen(j);
                break;
            }
        }

    },

    removeScreenByName:function (nm) {
        for (var j = 0; j < this.screens.length; j++) {
            if (this.screens[j].name == nm) {
                var remScreen = this.screens.splice(j, 1);
                if (remScreen[0].wins) {
                    this.skipSaving = true;
                    for (var i = remScreen[0].wins.length - 1; i >= 0; i--)
                        remScreen[0].wins[i].close();
                    this.skipSaving = false;
                }
                if (this.currentScreen == remScreen[0]) {
                    me.currentScreen = null;
                    if (j >= this.screens.length)
                        j--;
                    //this.setScreen(j);
                    return j;
                }
                return -1;
            }
        }
        return -1;
    },

    setScreen:function (index) {
        var me = this,
            anim = null;
        if (!Ext.getCmp('centerRegion').el) {
            setTimeout(function() {
                me.setScreen(index);
            }, 50)
            return;
        }
        //hide win
        var wreg = Ext.getCmp('centerRegion').getWidth(),///2,
            hreg = Ext.getCmp('centerRegion').getHeight() ///2;
        if (me.currentScreen) {
            me.currentScreen.holder=[Ext.getCmp('centerRegion').getWidth(),Ext.getCmp('centerRegion').getHeight() ]
            for (var j = 0; j < me.currentScreen.wins.length; j++)
                me.currentScreen.wins[j].hide();
        }
        me.currentScreen = me.screens[index];
        if (me.currentScreen.wins) {

          var wreg, hreg, needResize = false
          if (me.currentScreen.holder) {
            wreg = Ext.getCmp('centerRegion').getWidth();
            hreg = Ext.getCmp('centerRegion').getHeight();
            needResize = wreg != me.currentScreen.holder[0] || hreg != me.currentScreen.holder[1]
          }
          for (var j = 0; j < me.currentScreen.wins.length; j++){
            if (needResize) {
                me.currentScreen.wins[j].constrain = false
            }
            me.currentScreen.wins[j].show();
          }
          if (needResize) {
              me.resizeWindowsToScreen(wreg, hreg, me.currentScreen.holder[0], me.currentScreen.holder[1])
          }
        } else {
            me.screens[index].wins = [];
            var scrWins = me.screens[index].windows;
            if (scrWins == null)scrWins = [];
            for (var j = 0; j < scrWins.length; j++){
                if (!scrWins[j]) scrWins[j]= {};
                scrWins[j].config.screenInitialization=true;
                if (me.needCalcPosition) {
                    scrWins[j].config.width = wreg/2;//20;
                    scrWins[j].config.height = hreg/2;//20;
                    scrWins[j].config.x *= wreg/2;
                    scrWins[j].config.y *= hreg/2;

                } else {
                  scrWins[j].config.constrain = false
                }
                me.createWindow(scrWins[j].config.type, scrWins[j], anim);
            }
            if (me.screens[index].holder) {
                wreg = Ext.getCmp('centerRegion').getWidth();
                hreg = Ext.getCmp('centerRegion').getHeight();
                if (wreg!=me.screens[index].holder[0] || hreg!=me.screens[index].holder[1]) {
                        me.resizeWindowsToScreen(wreg, hreg, me.screens[index].holder[0], me.screens[index].holder[1])
                }
            }
          if(me.needCalcPosition) {
            me.saveInLocalStorage.call(me);
            me.needCalcPosition = false;
          }


        }
        me.fireEvent('screen_layout_change',me.currentScreen.layoutType || 0);

        me.doLayoutScreen();
    },


    openWindow:function (config, beforeWinShow) {
        var win, me = this;
        // console.log("config: %j", config);
        win = Ext.create('top.view.BaseWindow', config);
        if(me.currentScreen){
            me.currentScreen.wins.push(win);
            Ext.getCmp('centerRegion').add(win);
        }

        win.on({
            activate:me.updateActiveWindow,
            beforeshow:me.updateActiveWindow,
            deactivate:me.updateActiveWindow,
//            minimize: me.minimizeWindow,
            destroy:me.onWindowClose,
           /* show:function (w) {
                var anim = {endOpacity:1, easing:'easeIn', duration:.9};
                win.getEl().fadeIn(anim);
                win.getEl().shadow.el.fadeIn(anim);
            },*/
            dragstart:me.dragStartHandler,
            drag:me.dragHandler,
            dragend:me.dragEndHandler,
            beforestart:me.beforeStart,
            scope:me
        });



        if(beforeWinShow)
            beforeWinShow(win);
        win.show();
        me.doLayoutScreen();

        return win;
    },



    getActiveWindow:function () {
        var win = null,
            zmgr = this.getDesktopZIndexManager();

        if (zmgr) {
            // We cannot rely on activate/deactive because that fires against non-Window
            // components in the stack.

            zmgr.eachTopDown(function (comp) {
                if (comp.isWindow && !comp.hidden) {
                    win = comp;
                    return false;
                }
                return true;
            });
        }

        return win;
    },

    setActiveWindow:function (w) {
        var zmgr = this.getDesktopZIndexManager();
        if (zmgr) {
            zmgr.bringToFront(w);
        }
    },

    getDesktopZIndexManager:function () {
        if (this.currentScreen) {
            var windows = this.currentScreen.wins;
            // TODO - there has to be a better way to get this...
            return (windows.length && windows[0].zIndexManager) || null;
        } else {
            return null;
        }
    },

    getWindowByID:function (id) {
        for (var j = 0; j < this.currentScreen.wins.length; j++)
            if (this.currentScreen.wins[j].id==id)
                return this.currentScreen.wins[j];
        return null;
    },

    getWindowByType:function (type) {
        for (var j = 0; j < this.currentScreen.wins.length; j++)
            if (this.currentScreen.wins[j].type == type)
                return this.currentScreen.wins[j];
        return null;
    },
    closeByType: function(type) {
        var win = WINDOWSMNG.getWindowByType(type);
        if (win) {
            win.close();
        }
    },
    existWindow:function(win){
        return this.currentScreen.wins.indexOf(win);
    },

    updateActiveWindow:function () {
        var me = this, activeWindow = me.getActiveWindow(), last = me.lastActiveWindow;
        if (!activeWindow || (last && activeWindow && (activeWindow.id.replace("-ghost", "") === last.id))) {
            return;
        }
        var ha = Ext.get(activeWindow.id + '_header');
        if(!ha) return;
        if (last) {
            if (last.el && last.el.dom) {
                var h = Ext.get(last.id + '_header');
                if (h){
                    h.removeCls("radarlite-active-win");
                }
                if (Ext.get(last.id)) {
                    Ext.get(last.id).removeCls("radarlite-active-win");
                }

            }
            last.active = false;
            last.fireEvent('deactivate_window');
        }

        me.lastActiveWindow = activeWindow;

        if (activeWindow && ha) {

            ha.addCls("radarlite-active-win");
            Ext.get(activeWindow.id).addCls("radarlite-active-win");
            activeWindow.minimized = false;
            activeWindow.active = true;

            activeWindow.fireEvent('activate_window');
        }


    },

    loadWorkspace:function (from) {
        this.workspaceName = this.wsname + (this.workspace == "Default" ? "" : "_" + this.workspace) + "_screens";
        if (this.useLocalStorage) {
            this.currentWS = localStorage[this.workspaceName]
            if (this.currentWS) {
                var localscreens = JSON.parse(this.currentWS);
                this.screens = localscreens;
            } else {
                if (window.user_country) {
                    this.screens = this.createDefaultCountryWS();
                    this.needCalcPosition = true;//?
                } else {
                    this.screens = [
                        {name:'Screen1', windows:[]}
                    ];
                }
              this.currentWS = JSON.stringify(this.screens);
            }

            for (var j = 0; j < this.screens.length; j++) {
                this.screens[j].wins = null;
                if(this.screens[j].holder) {
                  this.screens[j].firstHolder = this.screens[j].holder.slice();
                }
            }
            this.wsScreenLoaded = true;
            this.fireEvent('workspace_changed', this.screens);
        }

    },


    //Worspace_handlers
    workspaceHandler:function (item, e, eOpts) {
        //console.log('item.text=' + item.text + ' item.checked=' + item.checked);
        if (item.checked) {
            this.workspace = item.text;
            localStorage[this.wsname + '_workspace'] = this.workspace;
            this.saveWorkspaces();
            this.loadWorkspace();
            // this.fireEvent('workspace_changed', item);
        } else {
            this.workspaceClose();
        }
    },

    layoutScreenHandler:function (item, e, eOpts) {
        if (item.checked) {
            var me = this;
            me.currentScreen.layoutType = item.value;
            this.doLayoutScreen();
        }
    },

    resizeHandler:function (view, width, height, oheight, owidth, eOpts) {
        this.resizeWindowsToScreen(width, height, oheight, owidth)
    },

    resizeHandlerViewPort:function (view, width, oheight, owidth, eOpts) {
        if (!this.currentScreen)return;
        if (this.currentScreen.layoutType !== 0){
            this.doLayoutScreen();
        } else {
            var centerRegion = Ext.getCmp('centerRegion');
            /*var floatingItems = [].concat(centerRegion.floatingItems.items);
             centerRegion.floatingItems = [];
             for (var j = 0; j < this.currentScreen.wins.length; j++) {
             var wj = this.currentScreen.wins[j];
             if (wj.floating) {
             wj.floating= false;
             setTimeout(function(){
             centerRegion.floatingItems.items = [].concat(floatingItems);
             wj.floating = true;
             },3000);
             }
             }*/
        }
    },

    beforeStart:function(view, e, eOpts ){
        //console.log('beforeStart');

    },

    dragStartHandler:function (view, e, eOpts) {

    },

    dragHandler:function (view, e, eOpts) {
        //if (this.currentScreen.layoutType == 0)

        /*for (var j = 0; j < this.currentScreen.wins.length; j++) {
    var wj = this.currentScreen.wins[j];
    if (wj.layoutable) {
        var wjp =  wj.getPosition();
        var lastXY = e.getXY();
        if (wj == view.comp){
            console.log('%j',view) ;
            continue;
        }
        //   console.log('drag  %d -> [%d , %d]   %d ->[%d , %d]', lastXY[0], wjp[0],wjp[0] + wj.width, lastXY[1], wjp[1],wjp[1] + wj.height);
        if (lastXY[0] >= wjp[0] && lastXY[0] <= wjp[0] + wj.width &&
            lastXY[1] >= wjp[1] && lastXY[1] <= wjp[1] + wj.height) {
            console.log('   %d %d %d %d --> %d %d', wjp[0] , wjp[1], wj.width, wj.height,this.dragStartPosition[0],this.dragStartPosition[1]);
            if (this.flyed && this.flyed!=wj && this.flyed.dd && this.flyed.dd.startPosition )
            //   Ext.fly(this.flyed).moveTo(view.comp.x,view.comp.y, { easing:'easyOut', duration:10 })
                Ext.fly(this.flyed).setPosition(this.flyed.dd.startPosition[0],this.flyed.dd.startPosition[1], { easing:'easyOut', duration:10 })


            view.comp.x = wjp[0];
            view.comp.y = wjp[1];
            this.flyed = wj;
            wj.setPosition(this.dragStartPosition[0],this.dragStartPosition[1], { easing:'easyOut', duration:10 })
            break;
        }
    }
}*/

    },

    dragEndHandler:function (view, e, eOpts) {
        if (this.currentScreen.layoutType == 0)
            return;

        this.flyed=null;
        this.doLayoutScreen();
    },

    consoleLog: function(){
        var argsArray = Array.prototype.slice.call(arguments),
            d = new Date();
        argsArray[0]= d.getMinutes()+':'+ d.getSeconds()+':'+ d.getMilliseconds()+ " "+argsArray[0];
        //argsArray[1]=argsArray[0]+' '+argsArray[1];
        //argsArray.splice(0, 1);
        //console.log.apply(null, argsArray);
        //console.log.apply(console, argsArray);
    },

    getDate: function(){
        var d = new Date();
        return      ("00" + d.getHours()).slice(-2) + ":" +
            ("00" + d.getMinutes()).slice(-2) + ":" +
            ("00" + d.getSeconds()).slice(-2);
    },
    getTime: function(){
        var d = new Date();
        return    ("00" + d.getHours()).slice(-2) + ":" +
            ("00" + d.getMinutes()).slice(-2) + ":" +
            ("00" + d.getSeconds()).slice(-2)+"."+("000" + d.getMilliseconds()).slice(-3);
    },

    doLayoutScreen:function () {

        function layouter1(winds, wcenter, hcenter) {
            function intersectRect(wr1, wr2) {
                var r1 = wr1.getPosition(), r2 = wr2.getPosition(),
                    r1s = wr1.getSize(), r2s = wr2.getSize();
                return !(r2[0] > r1[0] +r1s.width ||
                r2[0] + r2s.width < r1[0] ||
                r2[1] > r1[1] + r1s.height ||
                r2[1] + r2s.height < r1[1]);
            }
            var need = false;
            for (var i=0; i < winds.length-1; i++) {
                if(need) break;
                for (var j=i+1; j < winds.length; j++) {
                    if (intersectRect(winds[i], winds[j])){
                        need =true;
                        break;
                    }
                }
            }
            if (!need) {
                return;
            }
            var sorted = _.sortBy(winds, function(w){
                var p = w.getPosition(), s = w.getSize();
                return (p[0]+ s.width/2) + (p1[1]+ 3*s.height/4)
            });
            //for
        }


        var me = this;
        if (me.currentScreen) {
            var winds = [];

            for (var j = me.currentScreen.wins.length - 1; j >= 0; j--) {
                var win = me.currentScreen.wins[j];
                if (win) {
                    if (win.layoutable) {
                        winds.push(me.currentScreen.wins[j]);

                    }
                } else {
                    winds.splice(j, 1);
                }
            }

            me.currentScreen.layoutType = me.currentScreen.layoutType || 0;
            if (me.currentScreen.layoutType == 0)
                return;
            var wcenter = Ext.getCmp('centerRegion').getWidth();
            var hcenter = Ext.getCmp('centerRegion').getHeight();
            var hcenter0 = winds.length > 2 ? hcenter / (1 + Math.floor((winds.length-1) / 2)) : hcenter;
            this.lastPolosa = this.lastPolosa || hcenter0;
            //console.log("this.lastPolosa="+this.lastPolosa +" "+ hcenter0 );
            winds.sort(function (w1, w2) {
                var w1p=w1.getPosition();
                var w2p=w2.getPosition();
                switch (me.currentScreen.layoutType) {
                    case 3:
                        break;
                    case 1:
                        return w1p[1] - w2p[1];
                        break;
                    case 2:
                        var lastPolosa2=me.lastPolosa/2;
                        var polosa = Math.floor(Math.abs(w1p[1])/lastPolosa2) -  Math.floor(Math.abs(w2p[1])/lastPolosa2);
                        return polosa == 0 ? w1p[0] - w2p[0] : polosa;
                        break;

                }
            });
            var xw = 0;
            var yw = y0 = Ext.getCmp('centerRegion').y;
            for (var j = 0; j < winds.length; j++) {
                var wd = winds[j];

                var wdx= wd.getPosition();
                // console.log(j+"sort rez "+ wd.title+ " " +wdx[0]+" "+wdx[1]);
                switch (me.currentScreen.layoutType) {
                    case 3:
                        xw += 30;
                        yw += 30;
                        ww = wcenter / 2;
                        hw = hcenter - 30 * winds.length;
                        break;
                    case 1:
                        xw = 0;
                        yw = y0 + j * hcenter / winds.length;
                        ww = wcenter;
                        hw = hcenter / winds.length;
                        break;
                    case 2:
                        xw = (j % 2) * wcenter / 2;
                        yw = y0 + Math.floor(j / 2) * hcenter0;
                        ww = wcenter / 2;
                        hw = hcenter0;
                        break;

                }
                //console.log(j+" "+ wd.title+ " " +xw+" "+yw);
                wd.setPosition(xw, yw, { easing:'easyOut', duration:100 }).
                    setSize(ww, hw, { easing:'easyOut', duration:100 });
                ;
            }
            this.lastPolosa = hcenter0;
        }
    },
    getNewsMngr: function() {
        if (!this.newsMngr){
            this.newsMngr = Ext.create('Radarlite.view.news.newsMngr')
        }
        return this.newsMngr
    },

//Worspace_handlers
    workspaceClose:function () {
        //console.log('saveWorkspace');
        this.saveInLocalStorage();
        this.skipSaving = true;
        this.currentScreen = null;
        for (var j = 0; j < this.screens.length; j++) {
            var remScreen = this.screens[j];
            if (remScreen.wins) {
                for (var i = remScreen.wins.length - 1; i >= 0; i--)
                    remScreen.wins[i].close();
            }
        }
        this.skipSaving = false;

    },

    saveWorkspaces:function() {
        var me = this;
        //console.log("saveWorkspaces workspace:%s workspaces:%j", me.workspace, me.workspaces);
        if (me.useLocalStorage) {
            localStorage[me.wsname + '_workspaces'] = JSON.stringify(me.workspaces);
        } else {
            me.serverService.sendRequest("SET_WORKSPACES", {wsname:me.wsname,
                workspaces:{workspace:me.workspace, workspaces: me.workspaces}});
        }
    },

    resizeWindowsToScreen: function(w, h, ow, oh) {
      var me = this
      if (!me.currentScreen)return;
      var ws = me.currentScreen.wins;
      var cx = Math.round(1000*w/ow)/1000;
      var cy = Math.round(1000*h/oh)/1000;
      if (ws) {
        for (var i = 0; i < ws.length; i++) {
          var w = ws[i];
          w.constrain = false
          var p = w.getPosition();
          var sz = w.getSize();
          //console.log('pos: %j', p);
          //console.log('size: %j', sz);
          //console.log('cx'+cx+' cy' + cy);
              var nx = Math.round(p[0] * cx);
              var ny = Math.round(p[1] * cy);
              if (ny < 32) ny=32
              if (nx < 0) nx=0

          w.setPosition(nx, ny - 32)
              w.setSize(Math.round(sz.width * cx), Math.round(sz.height * cy));
              //console.log('pos=>: %j', w.getPosition());
              //console.log('size=>: ' + w.getSize().width + ' x ' + w.getSize().height);
                w.hide();
              w.constrain = true
                w.show();

        }
      }
    },
    getWSSnapshot:function (withConfig) {
        var me = this, ssnapshot = [];
        var currentWS;
        if(	!me.wsScreenLoaded){
            return;
        }
        CONTROLLER.fireEvent('ongetsnapshot');
        var region = Ext.getCmp('centerRegion');
        var currentNewHolder = [Ext.getCmp('centerRegion').getWidth(), Ext.getCmp('centerRegion').getHeight()];
        //console.log('>>>>>>>>>>oldHolder', oldHolder, '>',currentNewHolder);
        currentWS = JSON.parse(this.currentWS);
        for (var j = 0; j < this.screens.length; j++) {
            if (withConfig && this.currentScreen == this.screens[j]){
              //console.log('$$$> USE new holder', this.screens[j].firstHolder, '>', currentNewHolder);
              this.screens[j].holder = currentNewHolder;
              this.screens[j].firstHolder = currentNewHolder.slice();
            } else {
                //console.log('$$$> WILL REUSE old holder', this.screens[j].holder, '>', this.screens[j].firstHolder);
              //  this.screens[j].holder = this.screens[j].firstHolder.slice();


            }
            var screenName = this.screens[j].name;
            var ws = this.screens[j].wins;
            var currentScreen = currentWS.find( function(ws){ return ws.name === screenName});
            var wsnapshot = [];
            if (ws) {
                for (var i = 0; i < ws.length; i++) {
                    if (ws[i].needSnapshot) {
                        if (!ws[i].items){
                            return;
                        }
                        var w = ws[i].items.getAt(0);
                        var wBox = ws[i].getBox();
                        var useWBox =  wBox.y > -1000 && wBox.x > -1000;
                       if (w) {
                            var c= w.controller;
                            w = c && c.getSnapshot ? c.getSnapshot() :	w.getSnapshot ? w.getSnapshot() : null;
                            if (!w) {
                                return;//continue;
                            }
                           var curWin = currentScreen && currentScreen.windows.find(function(win){ return  win.config.type === w.config.type});
                         //console.log('$$$> before config=', w.config);
                            if ((withConfig && me.currentScreen == me.screens[j]) || !curWin || !curWin.config) {
                              w.config.x = useWBox ? wBox.x : ws[i].x;
                              w.config.y = useWBox ? wBox.y - 32 : ws[i].y;
                              w.config.width = wBox.width;
                              w.config.height = wBox.height;
                              //console.log('$$$> set  w.config now=', w.config,'holder=',this.screens[j].holder,useWBox);
                            } else {

                              var cfg = curWin.config
                              w.config.x = cfg.x;
                              w.config.y = cfg.y;
                              w.config.width = cfg.width;
                              w.config.height = cfg.height;
                              //console.log('$$$> reapply', w.config,'holder=',this.screens[j].holder);
                            }

                            wsnapshot.push(w);
                        } else {
                            return;
                        }
                    }
                }
              ssnapshot.push({name:this.screens[j].name,
                  holder: withConfig && me.currentScreen == me.screens[j]  ? this.screens[j].holder : this.screens[j].firstHolder ,
                  layoutType:this.screens[j].layoutType, windows:wsnapshot});
            } else {
                ssnapshot.push({name:this.screens[j].name,
                  holder: this.screens[j].holder,
                  layoutType:this.screens[j].layoutType, windows:this.screens[j].windows});
            }

        }
        return JSON.stringify(ssnapshot);

    },


    saveInLocalStorage:function (name, snapshot) {
        snapshot = snapshot ||this.getWSSnapshot(true);
        if (snapshot) {
            this.currentWS = snapshot;
            localStorage[ name || this.workspaceName] = snapshot;
            //console.log('$$$$$SaveInLocalStorage');
           /* var hasChanges = false,
                lsc = localStorage[ this.wsname +'_columns'];
            lsc = lsc ? JSON.parse(lsc) : {};
            JSON.parse(snapshot).windows.forEach(function(w, ind){
                if(w.columns) {
                    lsc[s.name.split('.').pop()] = s.columns;
                    hasChanges = true;
                }
            });
            if (hasChanges) {
                localStorage[ me.wsname + 'columns'] = JSON.stringify(lsc);
            }*/
        }
    },

    saveInLocalStorageColumns:function (name, columns) {
            var hasChanges = false,
                lsc = localStorage[ this.wsname +'_columns'];
            lsc = lsc ? JSON.parse(lsc) : {};
            lsc[name.split('.').pop()] = columns;
            localStorage[ this.wsname + '_columns'] = JSON.stringify(lsc);
    },

    getColumnsByClass: function(className) {
        var lsc = localStorage[this.wsname +'_columns'],
            nm = className.split('.').pop();
        if (lsc){
            return JSON.parse(lsc)[nm] || []
        } else {
            return [];
        }
    },
/*
    prepareFixSecurity: function(){
        var me = this;

       me.getFixWSClient().then(
            function (fixWS) {
                CONTROLLER.showNotification('', 'FIX Server', 'Start loading security information', 3000)
                SETTINGS.fix.markets.forEach(function(m){
                    fixWS.securityList({'35':'x', '100':m, '263':0,  '559':'4' });

                })
                //XVIE
                //fixWS.securityList({'35':'x', '100':'XNYS', '263':0,  '559':'4' });
                localStorage[me.wsname + '_fix_security'] = (new Date()).toDateString();
            },
            function(err){
                CONTROLLER.showNotification(err, 'FIX Server', 'Error in connection establishment', 5000)
            }
        )
    },*/

    getFixWSClient: function(){
        var me = this,
            deferred = new Ext.Deferred();
        deferred.resolve(CONTROLLER.fix.sessions[0].fix);
        return deferred.promise;

    },



    createDefaultCountryWS: function() {
        var screen = {name: "Screen1", layoutType:0, windows:[]},
            region = Ext.getCmp('centerRegion'),
            width = region ? region.getWidth() : 800,
            height = region ? region.getHeight() : 600,
            width2 = width/2,
            height2= height/2,
            marketPage = {
               config: {
                   type: 'top.view.marketgrid.MarketGrid',
                   x: 0,
                   y:0,
                   width:0.5,
                   height:0.5,
               },
                tabs: [{
                    name: 'Default', symbol: '', table: [], dynamic: true}]
            },
            historyChart = {
                config: {
                type: "top.view.historychart.HistoryChart",
                x: 1,
                y: 1,
                width:width2,
                height:height2,
                },
                tabs: [] //{"name": "INTC","symbol": "INTC"}
            },
            intradayChart = {
                config: {
                    type: "top.view.intradaychart.IntradayChart",
                    x: 1,
                    y: 0,
                    width:width2,
                    height:height2,
                },
                tabs: []
            },
            news ={
                config: {
                    type: "top.view.news.News",
                    x: 0,
                    y: 1,
                    width:width2,
                    height:height2,
                },
               // "symbol": "DAX",
                dynamic: true,
                onlySymbolNews: false
            }

        var groupCountry = CONTROLLER.serverFiles.groups.find(function(g) {
            return g.CountryName ==  window.user_country || g.CountryCode ==  window.user_country;
        });
        if (groupCountry) {
            var gr = CONTROLLER.serverFiles.groupItems.find(function(gi) {
                return groupCountry.groupId == gi.groupId;
            });
            if (gr) {
                if (typeof gr.symbols === 'string') {
                    gr.symbols = gr.symbols.split('+');
                }
                 marketPage.tabs[0].table =  gr.symbols.map(function(s){
                    return groupCountry.Server ? {
                        Symbol: s,
                        server : groupCountry.Server,
                        exchange: groupCountry.Provider
                    } : {
                            Symbol: s,
                            src: groupCountry.Src ? groupCountry.Src.toLowerCase() : 'iex',
                            activeSrc: groupCountry.Src ? groupCountry.Src.toLowerCase() : 'iex'
                        }
                }) || [];
                var symbol = gr.symbols.length && gr.symbols[0];
                screen.windows.push(marketPage);
                if (symbol) {
                    var symbolSrc = marketPage.tabs[0].table[0].src ? 'iex' : '';
                    historyChart.tabs.push({name: CONTROLLER.sanitarize(symbol), symbol: symbol, symbolSource:symbolSrc, dynamic: true});
                    intradayChart.tabs.push({name: CONTROLLER.sanitarize(symbol), symbol: symbol, symbolSource:symbolSrc, dynamic: true});
                    news.symbol = symbol;
                }
                screen.windows.push(historyChart);
                screen.windows.push(intradayChart);
                screen.windows.push(news);
            }
        }
        //console.log('$$$$$$ country screen '+JSON.stringify(screen));
        return [screen];
    }
    //                    [{"name":"Screen1","layoutType":0,"windows":[
    // {"config":{"type":"top.view.marketgrid.MarketGrid","x":4,"y":0,"width":800,"height":281},"tabs":[{"name":"Default","symbol":"","
    // table":["CARL-B.CO","CHR.CO","COLOB.CO","DANSKE.CO","DSV.CO","FLS.CO","GEN.CO","GN.CO","JYSK.CO","MAERSK-B.CO","NDA-DKK.CO","NOVO-B.CO","NZYM-B.CO","PNDORA.CO","TDC.CO","TOP.CO","TRYG.CO","VWS.CO","WDH.CO"],"dynamic":true}],"columns":[{"hidden":false,"dataIndex":"Symbol","width":100},{"hidden":false,"dataIndex":"Name","width":100},{"hidden":true,"dataIndex":"Sector","width":100},{"hidden":false,"dataIndex":"StockExchange","width":100},{"hidden":true,"dataIndex":"server","width":100},{"hidden":true,"dataIndex":"LastTradeTime","width":100},{"hidden":true,"dataIndex":"LastTradeDate","width":100},{"hidden":false,"dataIndex":"LastTradePrice","width":100},{"hidden":false,"dataIndex":"LastTradeVolume","width":100},{"hidden":true,"dataIndex":"Change","width":100},{"hidden":true,"dataIndex":"ChangePercent","width":100},{"hidden":false,"dataIndex":"Volume","width":100},{"hidden":false,"dataIndex":"Bid","width":100},{"hidden":false,"dataIndex":"Ask","width":100},{"hidden":false,"dataIndex":"BidSize","width":100},{"hidden":false,"dataIndex":"AskSize","width":100},{"hidden":false,"dataIndex":"Open","width":100},{"hidden":false,"dataIndex":"Close","width":100},{"hidden":true,"dataIndex":"WeekLow","width":100},{"hidden":true,"dataIndex":"WeekHigh","width":100},{"hidden":true,"dataIndex":"Dividend","width":100},{"hidden":true,"dataIndex":"Currency","width":100},{"hidden":true,"dataIndex":"SecurityId","width":100},{"hidden":true,"dataIndex":"SecurityIdSource","width":100},{"hidden":true,"dataIndex":"id","width":100}]},{"config":{"type":"top.view.news.News","x":4,"y":277,"width":802,"height":293},"dynamic":true,"onlySymbolNews":false},{"config":{"type":"top.view.intradaychart.IntradayChart","x":805,"y":5,"width":746,"height":273},"tabs":[{"name":"CARL-B.CO","symbol":"CARL-B.CO","dynamic":true}]},{"config":{"type":"top.view.historychart.HistoryChart","x":804,"y":272,"width":748,"height":298},"tabs":[{"name":"CARL-B.CO","symbol":"CARL-B.CO"}]}]}]




})


