Ext.define("top.view.portfolio.portfolioForm", {
    extend:'Ext.form.Panel',
    viewModel: {
        data : {
            rec: {
                name:'',
                type: 1,
                currency:'USD',
                share: 0
            },
            updating : false
        }

    },
    margin:5,
    bodyPadding: 10,
    fieldDefaults: {
        labelAlign: 'right',
        labelWidth: 75,
        msgTarget: 'side'
    },
    items: [
        {
            xtype: 'textfield',
            fieldLabel: 'Name',
            allowBlank:false,
            bind: {
                value: '{rec.name}'
            }

        },
        {
            xtype: 'combobox',
            fieldLabel: 'Type',
            allowBlank:false,
            name: 'type',
            bind: {
                value: '{rec.type}',
                disabled: '{updating}'
            },
            store: {
                fields: ['type', 'nm'],
                data: [[1,"Trade"],[2,"Summation"]]
            },
            displayField: 'nm',
            valueField: 'type',
            typeAhead: true,
            queryMode: 'local',
            emptyText: 'Select a type...'
        },
        /*{
            xtype: 'combobox',
            allowBlank:false,
            fieldLabel: 'User',
            name: 'user',
            displayField: 'Name',
            valueField: 'PKid',
            store: {
                fields:['PKid', 'Name', 'UserDescription', 'UserAccessRights'],
                data: []
            },
            bind: {
                value: '{rec.ClientId}',
                disabled: '{updating}'
            },

            typeAhead: true,
            queryMode: 'local',
            emptyText: 'Select a user..'
        },*/
        {
            xtype: 'combobox',
            allowBlank:false,
            fieldLabel: 'Currency',
            name: 'currency',
            displayField: 'name',
            valueField: 'symbol',
            store:  {
                fields: ['name' , 'symbol', 'currency_id'],
                data: []//Radarlite.app.getController("Main").dataHolder.currency
            },
            listConfig:{
                getInnerTpl:function (displayField) {
                  //  return '<div style="background:url(Images/Flags/16x16/{Country}.png) left center no-repeat;padding-left:18px;float:left;overflow:hidden;white-space:nowrap; width:18px; height:16px">{name}</div><div style="overflow:hidden;white-space:nowrap;">{symbol}</div>';
                    return '{symbol} {name}';
                }
            },
            bind: {
                value: '{rec.currency}',
                disabled: '{updating}'
            },
            typeAhead: true,
            queryMode: 'local',
            emptyText: 'Select a currency...'
        },

        {
            xtype: 'combobox',
            allowBlank: false,
            fieldLabel: 'Share',
            name: 'share',
            displayField: 'nm',
            valueField: 'type',
            store: {
                fields: ['type', 'nm'],
                data: [["0", "Private"], ["1", "Shared for friend"], ["2", "Common shared"]]
            },
            bind: {
                value: '{rec.share}',
            }/*
         listConfig:{
         getInnerTpl:function (displayField) {
         //return '<div style="background:url(Images/Flags/16x16/{Country}.png) left center no-repeat;padding-left:18px;float:left;overflow:hidden;white-space:nowrap; width:18px; height:16px">{name}</div><div style="overflow:hidden;white-space:nowrap;">{Symbol}</div>';
         }
         },*/
        }

    ],
    getWinConfig:function (par) {
        var obj = {
            width:300,
            height:360,
            title: STRINGS.get('portfolioNew'),
            iconCls:'icon-portfolio',
            type:'Radarlite.view.portfolio.portfolioFormModel',
            animCollapse:false,
            border:false,
            needSnapshot:false,
            showLoading:false,
            resizable:false,
            layoutable:false,
            layout:'fit'
        };
        Ext.apply(obj, par);
        return obj;
    },





    initComponent:function() {
        var me = this,
            saveText = STRINGS.get(me.record ? 'update' : 'addNew');
        if (me.record){
            me.getViewModel().set('rec', me.record);
           // me.getViewModel().set('rec.ClientId', me.record.UserId);
            me.getViewModel().set('rec.type', me.record.portfolio_type);
            me.getViewModel().set('updating', true);
        }
        me.buttons = [
            {
                text: saveText,
                handler: function(){
                    if (me.isValid()){
                        var rec = me.getViewModel().get('rec');
                        if (me.record){
                            rec.PortfolioId = me.record.PKID;
                        }
                        me.up('window').setLoading(true);
                        var oper = me.record ? 'UPDATE_PORTFOLIO' : 'ADD_PORTFOLIO',
                            timeout = Ext.defer(function(){
                                timeout = 0;
                                me.up('window').close();

                            }, 1200);
                        if (me.record ) {
                            rec = { name: rec.name, share: rec.share, portfolio_id: rec.portfolio_id}
                        } else {
                            //rec.portfolio_type = rec.type;
                            delete rec.portfolio_type;
                        }
                        me.manager.psService.sendCommand(oper, rec, {one:true, decode:true, handler:function(data, qid, res){
                            if (timeout){
                                clearTimeout(timeout);
                            }
                            me.up('window').setLoading(false);
                            if (CONTROLLER.alert(oper, data)){
                                me.manager.portfolioChanged(data, oper === 'ADD_PORTFOLIO' ? 1 : 2);
                                me.up('window').close();
                            }
                        }});
                    }
//<cmd _name="ADD_PORTFOLIO" Name="test1" Type="1" CurrencyId="36" ClientId="1123" MaxDelta="0.000000" MPB="0.000000"/>

                }
            },
            {
                text:'Close',
                handler: function(){
                    me.up('window').close();
                }
            }
        ];

        function getData(){
            var ar = [].concat(Radarlite.app.getController("Main").dataHolder.currency);
            Ext.each(ar, function(i){
                i.Country =  Radarlite.app.getController("Main").dataHolder.countries.getCountryName(i.PKid).replace(" ", "-")
            });
            return ar;
        }


        this.callParent(arguments);
        var user = me.down('combobox[name=user]'),
            currency = me.down('combobox[name=currency]'),
            types = me.down('combobox[name=type]');
        Ext.defer( function(){
            types.unsetActiveError();
        },50);
        me.manager.fillCombo(currency, me.manager.psService.currencies,  me.record ? me.record.currency : null);
        //me.manager.loadCombo({command:'DEPENDENT_USERS', params:{}}, user, me.record ? me.record.UserId : null);
        //me.manager.fillCombo(currency, getData(), me.record ? me.record.CurrencyId : null);
    }

});
