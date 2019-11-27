/**
 * Created by Victor on 28.08.2015.
 */

Ext.define('top.mixins.TabHelper', {
    extend: 'Ext.plugin.Abstract',
    alias: 'plugin.tabhelper',
 statics: {
     tabCounter:0
    },
    requires: [
        'Ext.menu.Menu'
    ],
    init: function (cmp) {
        var me = this;
        me.setCmp(cmp);
        cmp.tabMenu = new Ext.menu.Menu({
            margin: '0 0 10 0',
            floating: true,
            items: [
                {
                    iconCls: 'icon_update',
                    text: STRINGS.get('rename'),
                    handler: function (widget, event) {
                        var btnTab = cmp.lookupReference(cmp.currentTabId),
                            oldName = btnTab.getText();

                        Ext.MessageBox.prompt(STRINGS.get('rename') + "'" + oldName + "'", STRINGS.get('tabMarketName'), function (btn, text) {
                            if (btn == 'ok') {
                                text = cmp.checkNewName(text);
                                btnTab.setText(text);
                                var tab = _.find(cmp.tabs, {name: oldName});
                                tab.name = text;
                            }

                        });


                    }
                },
                {
                    iconCls: 'icon_delete',
                    text: STRINGS.get('delete'),
                    handler: function (widget, event) {
                        var btnTab = cmp.lookupReference(cmp.currentTabId)
                        Ext.MessageBox.confirm('Confirm Delete Tab', "Would you like to delete tab'" + btnTab.getText() + "'?", function (choice) {
                            if (choice == 'yes') {
                                var btnTabs = cmp.lookupReference(cmp.tabsName);//'gridtabs'
                                var tabInd = _.findIndex(cmp.tabs, {name: btnTab.getText()});
                                cmp.clear();
                                cmp.tabs.splice(tabInd, 1);
                                btnTabs.remove(btnTab);
                                cmp.currentTab = null;
                                if (cmp.tabs.length > 0) {
                                    tabInd = tabInd <= cmp.tabs.length - 1 ? tabInd : cmp.tabs.length - 1
                                    cmp.setTab(tabInd);
                                    if (btnTabs.items.items[tabInd]) {
                                        btnTabs.items.items[tabInd].setPressed(true);
                                    }

                                }
                            }

                        });

                    }
                }]
        })
    },



    checkNewName:function (nm) {
        var  txt = testName = nm || 'New Tab', ind = 1;
        while (_.find(this.tabs, {name: testName})) {
            testName = txt + (ind++);
        }
        return testName;
    },

    addNewTab: function() {
        var testName=this.checkNewName();
        this.lookupReference(this.tabsName).add(
            this.getTabItemObject({text: testName})
        );
        this.tabs.push({name:testName, symbol:''});
    },

    findTab: function(name){
        var btnTabs = this.lookupReference(this.tabsName);//'gridtabs'
        return _.find(btnTabs.items.items, function(i){
            return i.getText() == name;
        });
    },

    getTabItemObject:function(par) {
        var me = this;
        function addTabContextMenu(nmidn) {
            var nmid = nmidn;
            if (!Ext.get(nmid)) {
                setTimeout(function () {
                    addTabContextMenu(nmid);
                }, 1000)
            } else {
                Ext.get(nmid).on("contextmenu", function (e, t) {
                    e.stopEvent();
                    me.tabMenu.items.items[1].setDisabled(me.tabs.length <=1);
                    me.tabMenu.showBy(t);
                    me.currentTabId = nmid;
                    return false;
                })
            }
        }
        top.mixins.TabHelper.tabCounter++;
        var nmid = me.tabsName+"_"+ top.mixins.TabHelper.tabCounter;
        var o = {
            text: par.text,
            id : nmid,
            reference:nmid
        };
        addTabContextMenu(nmid);
        return o;
    },
    prepareTabs: function(){
        var me = this,
            tabs = [];
        if (!me.view.tabs){
            if (!me.view.symbol && me.view.record){
                me.view.symbol = me.view.record.Symbol;
            }
            me.view.tabs =  [{name: CONTROLLER.sanitarize(me.view.symbol) || 'Default', symbol: me.view.symbol || ''}];
            if (me.view.record){
                me.view.tabs[0].record = me.view.record;
            }
        }
        me.tabs = me.view.tabs;
        Ext.each(me.view.tabs, function(t, i){
            var o = me.getTabItemObject({text: t.name});
            if(i==0) {
                o.pressed = true;
            }
            tabs.push(o);
        });
        return  tabs;
    },
});
