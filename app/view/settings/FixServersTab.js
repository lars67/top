Ext.define('top.view.settings.FixServersTab', {
    extend: 'Ext.panel.Panel',
    alias: 'widget.settingsmarketgrid',
    bodyPadding: 5,
    border: 0,
    requires: [
        'top.view.settings.SettingsHeader',
        'top.model.FixServerModel',
        'Ext.window.Toast',
        'top.model.lvCombo'
    ],

    layout: {
        type: 'vbox',
        align: 'stretch',
        pack: 'start'
    },
    saveSettingActive: function(name, active){
        var server = _.find(SETTINGS.fix.servers, function(s){
           return s.name == name;
        });
        if (server) {
            server.active = active;
            top.service.Settings.changed = true;
        }
    },
    initComponent:function () {
        function showToast(t, s){
            Ext.toast({
                html: s,
                title: t,
                closable: false,
                align: 't',
                slideInDuration: 400,
                minWidth: 400
            });
        }
        SETTINGS.fix.servers.forEach(function(ser){
           delete ser.id;
        });
        var me = this,
            store =  Ext.create('Ext.data.Store', {
                model:'top.model.FixServerModel',
                data : SETTINGS.fix.servers
            }),
            form = Ext.create({
                xtype:'form',
                controller:'fixservers',
                viewModel: {
                    data : {
                        name: '',
                        url: '',
                        fixVersion: '',
                        senderCompID:'',
                        targetCompID:'',
                        updating: false
                    }
                },
                items : [
                    {
                        xtype: 'textfield',
                        allowBlank: false,
                        fieldLabel: STRINGS.get('name'),
                        labelWidth: 100,
                        reference: 'sessionName',
                        flex:1,
                        bind: {
                            value: '{name}',
                            readOnly: '{!updating}'

                        }
                    },
                    {
                        xtype: 'textfield',
                        allowBlank: false,
                        fieldLabel: STRINGS.get('url'),
                        labelWidth: 100,
                        reference: 'url',
                        flex:1,
                        bind: {
                            value: '{url}'
                        }
                    },
                    {
                        xtype: 'textfield',
                        allowBlank: false,
                        fieldLabel: STRINGS.get('senderCompID'),
                        labelWidth: 100,
                        reference: 'senderCompID',
                        flex: 1,
                        bind: {
                            value: '{senderCompID}'
                        }
                    },
                    {
                        xtype: 'textfield',
                        allowBlank: false,
                        fieldLabel: STRINGS.get('targetCompID'),
                        labelWidth: 100,
                        reference: 'targetCompID',
                        flex:1,
                        bind: {
                            value: '{targetCompID}'
                        }
                    },
                    {
                        xtype:'combo',
                        allowBlank: false,
                        fieldLabel: STRINGS.get('fixVersion'),
                        labelWidth: 100,
                        displayField: 'label',
                        valueField : 'value',
                        flex:1,
                        queryMode:'local',
                        store : Ext.create('Ext.data.Store', {
                            fields: ['label','value'],
                            data :[
                                {label: 'FIX.4.4', value: 'FIX.4.4'},
                                {label: 'FIX.4.2', value: 'FIX.4.2'}
                            ]
                        }),
                       bind: {
                          value: '{fixVersion}'
                       }
                    }
                ],

                buttons: [
                    {
                        text:'Load Security List',
                        handler: function() {
                            var nmf = this.up('form').getViewModel().data.name;
                            var title = 'Server ' + nmf;
                            var fix = CONTROLLER.fix.getSession(nmf);
                            if (fix.connected){
                                var win = Ext.MessageBox.show({
                                    title: title,
                                    msg: 'Loading security...',
                                    progressText: 'Loading...',
                                    width:300,
                                    modal : false,
                                    progress:true,
                                    closable:false,
                                    animateTarget: this
                                });

                                CONTROLLER.fix.loadSecurity(fix, true).then( function(){
                                        showToast(title, 'Security sucessfully loaded');
                                        win.hide();
                                    }, function(err) {
                                        win.hide();
                                        me.showToast(title, 'Problem '+ err);
                                    },
                                    function() {
                                        loadProgress += 20;
                                        if (loadProgress <= 100){
                                            win.updateProgress(loadProgress,'')
                                        }
                                    })
                            } else {
                                Ext.MessageBox.show({
                                    title: title,
                                    msg: 'Connection closed',
                                    width:300,
                                    modal : false,
                                    progress:true,
                                    closable:true,
                                    animateTarget: this
                                });
                            }


                        }

                    },
                    {xtype:'tbfill'},
                    {
                        text:'Back',
                        handler: function(){
                            var pnl = this.up('form').up('container').getLayout().setActiveItem(0);
                        }
                    },
                    {
                        text:'Save',
                        handler: function(){
                            var f = this.up('form'),
                               newServer = false,
                                rec = f.viewModel.get('rec');
                            if (!rec) {
                                rec = {name: f.viewModel.get('name'),
                                    url: f.viewModel.get('url'),
                                    fixVersion: f.viewModel.get('fixVersion'),
                                    senderCompID: f.viewModel.get('senderCompID'),
                                    targetCompID: f.viewModel.get('targetCompID'),
                                    updating: false}
                                SETTINGS.fix.servers = SETTINGS.fix.servers.concat(rec);
                                  f.up('container').getLayout().setActiveItem(0);
                                  CONTROLLER.fix.addSession(rec).then(function (fix) {        me.saveSettingActive(fix.sessionName, fix.fixServer.active);

                                        me.bindServerStatus(rec);
                                        showToast('', 'Session ' + rec.name + ' added');
                                        me.saveSettingActive(fix.sessionName, fix.fixServer.active);

                                  }, function () {
                                        showToast('Error', 'Session ' + rec.name + ' is\'t created');
                                        //me.refreshGrid();
                                    }).always(function(){

                                            me.refreshGrid();

                                    });



                                top.service.Settings.changed = true;
                             } else {
                                rec.set('name',f.viewModel.get('name')),
                                    rec.set('url', f.viewModel.get('url')),
                                    rec.set('fixVersion',f.viewModel.get('fixVersion')),
                                    rec.set('senderCompID',f.viewModel.get('senderCompID')),
                                    rec.set('targetCompID',f.viewModel.get('targetCompID'));
                                top.service.Settings.changed = true;
                                Ext.Msg.show({
                                    title: 'Current fix session will be reopened with new settings now?',
                                    message: 'Continue?',
                                    buttons: Ext.Msg.YESNO,
                                    icon: Ext.Msg.QUESTION,
                                    fn: function (btn) {
                                        if (btn === 'yes') {
                                            showToast('', 'Session '+rec.data.name +' openning');
                                            CONTROLLER.fix.reloadSession(rec.data).then (function(fix) {
                                                me.bindServerStatus(rec.data);
                                                showToast('', 'Session '+rec.data.name +' created');
                                                me.refreshGrid();
                                            }, function() {
                                                showToast('Error', 'Session '+rec.data.name +' is\'t created');
                                                me.refreshGrid();
                                            });
                                        }
                                    }
                                });
                                var pnl = this.up('form').up('container').getLayout().setActiveItem(0);
                            }

                        }

                    }
                ]
            });
        me.store = store;
        function getColor (name) {
            var fix = CONTROLLER.fix.getSession(name);
            if(fix.notStarted){
                return '#e2e25c';
            } else if(fix.connected){
                return '#0F0';
            } else {
                return '#F00';
            }
        }

        var panel = Ext.create(
            {
                xtype: 'container',
                layout: 'card',
                flex: 1,
                height: '100%',
                items: [
                    {
                        //region: 'west',
                        //width: 150,
                        xtype: 'grid',
                        resizable: 'true',
                        store: store,
                        viewConfig: {
                            enableTextSelection: true
                        },
                        tbar: [
                            {
                                xtype: 'tbfill'
                            },
                            {
                              text:STRINGS.get('fixLog'),
                              iconCls:'icon-fix',
                              handler: function(){
                                  WINDOWSMNG.createWindow('top.view.tools.FixLog', {});
                              }
                            },
                            {
                                text: 'Get default list',
                                handler: function () {
                                    SETTINGS.fix.servers.forEach(function(rec){
                                        CONTROLLER.fix.closeSession(rec.name);
                                    });
                                    SETTINGS.fix.servers = [];
                                    SETTINGS.loadUserSettings( function() {
                                        SETTINGS.fix.servers.forEach(function(s){
                                            delete s.id;
                                        });
                                        store.loadData(SETTINGS.fix.servers);
                                        var ipr = 0;
                                        SETTINGS.fix.servers.forEach(function(rec, ind) {
                                                CONTROLLER.fix.addSession(rec).then(function (fix) {
                                                    me.bindServerStatus(rec);
                                                    showToast('', 'Session ' + rec.name + ' added');
                                                    me.saveSettingActive(fix.sessionName, fix.fixServer.active);
                                                }, function () {
                                                    showToast('Error', 'Session ' + rec.name + ' is\'t created');
                                                    //me.refreshGrid();
                                                }).always(function(){
                                                    ipr++;
                                                    if(ipr === SETTINGS.fix.servers.length) {
                                                        me.refreshGrid();
                                                    }

                                                });

                                        });

                                        top.service.Settings.changed = true;

                                    }, ['fix']);
                                }
                            },
                            {
                                text: 'Add New Server',
                                handler: function () {
                                    var f = panel.getLayout().setActiveItem(1);
                                    f.viewModel.set({
                                        name: '',
                                        url: '',
                                        fixVersion: 'FIX.4.4',
                                        senderCompID: '',
                                        targetCompID: '',
                                        rec : null,
                                        updating: true
                                    })
                                }
                            }
                        ],
                        columns: [
                            {
                                text: 'Name',
                                dataIndex: 'name',
                                renderer: function (val, meta, rec) {
                                    return Ext.String.format('<span style="display:inline-block; width:16px;height:16px;background-color:{0};margin-right:5px"></span>{1}', getColor(val), val);
                                },
                            },
                            {
                                text: 'url',
                                //  width: 95,
                                flex: 1,
                                dataIndex: 'url'
                            },
                            {
                                text: 'fixVersion',
                                width: 90,
                                dataIndex: 'fixVersion'
                            },
                            {
                                text: 'senderCompID',
                                dataIndex: 'senderCompID',
                                width: 90,
                                hidden: true
                            },
                            {
                                text: 'targetCompID',
                                dataIndex: 'targetCompID',
                                width: 90,
                                hidden: true
                            },
                            {
                                menuDisabled: true,
                                sortable: false,
                                xtype: 'actioncolumn',
                                width: 35,
                                items: [
                                    {
                                        icon: 'resources/images/edit.png',
                                        margin: '0 5',
                                        handler: function (grid, rowIndex, colIndex) {
                                            var rec = grid.getStore().getAt(rowIndex);
                                            var f = panel.getLayout().setActiveItem(1);

                                            f.viewModel.set({
                                                name: rec.data.name,
                                                url: rec.data.url,
                                                fixVersion: rec.data.fixVersion,
                                                senderCompID: rec.data.senderCompID,
                                                targetCompID: rec.data.targetCompID,
                                                updating: false,
                                                rec: rec

                                            })

                                        }
                                    }]
                            },
                            {
                                menuDisabled: true,
                                sortable: false,
                                xtype: 'actioncolumn',
                                width: 35,

                                items: [
                                    {
                                        icon: 'resources/images/delete.png',
                                        handler: function (grid, rowIndex, colIndex) {
                                            var rec = grid.getStore().getAt(rowIndex);
                                            Ext.Msg.show({
                                                title: 'Current fix session "'+rec.data.name+'" will be removed?',
                                                message: 'Continue?',
                                                buttons: Ext.Msg.YESNO,
                                                icon: Ext.Msg.QUESTION,
                                                fn: function (btn) {
                                                    if (btn === 'yes') {
                                                        grid.getStore().removeAt(rowIndex);
                                                        SETTINGS.fix.servers = _.without(SETTINGS.fix.servers, _.findWhere(SETTINGS.fix.servers, {
                                                            name: rec.data.name}));
                                                        CONTROLLER.fix.closeSession(rec.data.name);
                                                        top.service.Settings.changed = true;

                                                    }
                                                }
                                            })
                                        }
                                    }
                                ]
                            },
                            {
                                menuDisabled: true,
                                sortable: false,
                                xtype: 'actioncolumn',
                                width: 35,
                                items: [
                                    {

                                        handler: function (grid, rowIndex, colIndex) {
                                            var rec = grid.getStore().getAt(rowIndex);
                                            var fix = CONTROLLER.fix.getSession(rec.data.name);
                                           // console.log('SWITCH FROM ===> '+ fix.connected);
                                            if (fix.connected) {
                                                CONTROLLER.fix.logoutSession(rec.data.name);
                                                me.saveSettingActive(rec.data.name, false);
                                            } else {
                                                me.saveSettingActive( rec.data.name, true);
                                                var startedObj = {};
                                                Ext.apply(startedObj, rec.data);
                                                delete startedObj.id;
                                                CONTROLLER.fix.addSession(startedObj).then(function(fix){
                                                    me.bindServerStatus(startedObj);
                                                    showToast('', 'Session '+startedObj.name +' created');
                                                     me.refreshGrid();
                                                }, function() {
                                                    showToast('Error', 'Session ' + startedObj.name + ' is\'t created');
                                                    me.refreshGrid();
                                                })
                                            }
                                        },
                                        getClass: function(value, meta, rec){
                                            var fix = CONTROLLER.fix.getSession(rec.data.name);
                                            if (fix.connected) {
                                                this.items[0].tooltip = 'Stop';
                                                return 'icon-stop';
                                            } else {
                                                this.items[0].tooltip = 'Start';
                                                return 'icon-start';
                                            }
                                        }
                                    }
                                ]
                            }

                        ]
                    },
                    form]

            } );

        me.items = [

            Ext.create('top.view.settings.SettingsHeader',{
                data : {
                    title : STRINGS.get('fixServers')+' ' +  STRINGS.get('settings'),
                    text :  STRINGS.get('settings.marketgrid.text')
                },
            }),
            panel];


        me.refreshGrid =function(fix) {
            console.log('refreshGrid=> '+SETTINGS.fix.servers.length);
            store.loadData(SETTINGS.fix.servers);
        }
        me.bindServerStatus=function(server) {
            var fix = CONTROLLER.fix.getSession(server.name);
            console.log('bindServerStatus=> '+server.name+' '+!!fix);
            if (fix){
                fix.on('socketconnect', me.refreshGrid);
                fix.on('socketdisconnect', me.refreshGrid);
            }
        }
        me.unbindServerStatus=function(server) {
            var fix = CONTROLLER.fix.getSession(server.name);
            console.log('unbindServerStatus=> '+server.name+' '+!!fix);
            if (fix){
                fix.un('socketconnect', me.refreshGrid);
                fix.un('socketdisconnect', me.refreshGrid);
            }
        }
        me.on('afterrender', function afterRender(){
            Ext.each(SETTINGS.fix.servers, me.bindServerStatus);
        });
        me.on('beforeclose', function (){
            Ext.each(SETTINGS.fix.servers, me.unbindServerStatus);
            me.un('afterrender', afterRender);
        });

        this.callParent(arguments);
    }

});

Ext.define('top.view.settings.FixServersTabsController', {
    extend: 'Ext.app.ViewController',
    alias: 'controller.fixservers',
    init: function() {
        console.log('Init');
        ;
    }

});

