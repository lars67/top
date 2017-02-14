Ext.define("top.view.order.orderWin",{
	"extend": "Ext.form.Panel",
	"requires" :[
        "Ext.form.field.ComboBox",
        "Ext.form.field.Checkbox",
        "Ext.form.field.Date",
		"top.view.order.orderWinController",
		"top.view.order.orderWinModel"],
	"controller": "order-orderwin",
	mixins: {
		basewindow : 'top.mixins.BaseWindow'
	},
	listeners: {
		beforerender : 'beforeRenderHandler',
		render : 'renderHandler',
		afterRender: 'afterRenderHandler'
	},
	padding:5,
	"viewModel": {
		"type": "order-orderwin"
	},

	items : [
		{
			xtype:'container',
			margin:'10 0 5 0',
			items:[
				{
					xtype:'image',
					reference:'symbolImg',
					width:140,
					height:40,
					border:0,
					style:{
						display:'block',
						'margin-left':'auto',
						'margin-right':'auto'
					},
					src:'resources/images/white140x40.png'
				}
			]
		},
		{
			xtype:'displayfield',
			labelWidth:0,
			fieldLabel:'',
			reference: 'symbolName',
			style:{
				'margin-left':'auto',
				'margin-right':'auto'
			}
		},
		{
			id:'symbolABL',
			itemId:'symbolABL',
			reference:'symbolABL',
			labelWidth:0,
			xtype:'displayfield',
			fieldLabel:'',
			padding:'0 5',
			width:'100%'
		},
		{
			xtype:'fieldcontainer',
			fieldLabel:'Vol/Price',
			labelWidth:80,
			combineErrors:true,
			msgTarget:'side',
			bind : {
				fieldLabel : '{labelVolPrice}'
			},
			layout:'hbox',
			padding:'0 5',
			pack:'center',
			defaults:{
				hideLabel:true
			},
			items:[
				{
					xtype: 'textfield',
					id:'ow_vol',
                    allowBlank:false,
					width:65,
                    flex:1
				},

				{
					xtype:'displayfield',
					labelWidth:0,
					value:'<b>@</b>',
					fieldLabel:'',
					width:12,
					margin: '0 5'
				},
				{
					xtype:'textfield',
					id:'ow_price',
					reference: 'ow_price',
					width:65,
                    flex:1
                }
			]
		},


	/*	{

			padding:'2 5',
			reference:'handlInst',
			xtype:'combo',
			displayField:'label',
			valueField:'value',
			fieldLabel: 'Order Handling(21)',
			store : {
				fields : ['label', 'value'],
				data : [
					{label: 'Automated(Private) execution order,no Broker intervention' , value:1 },
					{label: 'Automated(Public) execution order, Broker intervention OK' , value:2 },
					{label: 'Manual order, best execution' , value:3 }
				]
			},
			bind : {
				value : '{handlInst}',

			},
			labelWidth:80,
			queryMode:'local',
			editable:false
		},*/
		{
			//id:'ow_orderState',
			padding:'2 5',
			reference:'orderState',
			xtype:'combo',
			displayField:'label',
			valueField:'value',
			bind : {
				value : '{state}',
				fieldLabel:'{labelOrderState}'
			},
			labelWidth:80,
			queryMode:'local',

			editable:false
		},
		{
			id:'ow_orderType',
			padding:'2 5',
			reference:'orderType',
			xtype:'combo',
			displayField:'label',
			valueField:'value',
			bind : {
				value : '{type}',
				fieldLabel:'{labelOrderType}'
			},
			labelWidth:80,
			queryMode:'local',
			editable:false
		},
		{
			//	id:'ow_tif',
			reference:'tifs_combo',
			padding:'2 5',
			xtype:'combo',
			displayField:'label',
			valueField:'value',
			labelWidth:80,
			publishes: 'value',
			bind : {
				value : '{tif}',
				fieldLabel:'{labelTIF}'
			},
			queryMode:'local',
			editable:false
		},/*
		{
			//id:'ow_validTill',
			padding:'2 5',
			reference:'validTill',
			xtype:'datefield',
			displayField:'label',
			valueField:'value',
			value:new Date() ,
			labelWidth:80,
			bind:{
				disabled: '{no_gtd}',
				fieldLabel:'{labelValidTill}'
			},
			minValue:new Date()
		},*/
        ///Trade items
       /* {
            xtype: 'combobox',
            allowBlank:false,
            padding:'2 5',
            labelWidth:80,
            fieldLabel: 'Currency',
            reference:'currency',
            name: 'currency',
            allowBlank:false,
            displayField: 'Symbol',
            valueField: 'PKid',
            store:  {
                fields: ['PKid',	'Symbol',	'Name', 'Country'],
                data: []
            },
            listConfig:{
                getInnerTpl:function (displayField) {
                    return '<div style="background:url(Images/Flags/16x16/{Country}.png) left center no-repeat;padding-left:18px;float:left;overflow:hidden;white-space:nowrap; width:18px; height:16px">{name}</div><div style="overflow:hidden;white-space:nowrap;">{Symbol}</div>';
                }
            },
            bind: {
                value: '{currency}'
            },
            typeAhead: true,
            queryMode: 'local'

        },*/
        {
            xtype: 'textfield',
            id:'fee',
            padding:'2 5',
            allowBlank:false,
            labelWidth:80,
            fieldLabel:'Fee',
            reference: 'fee',
            bind : {
                value : '{fee}',
            },
            flex:1
        },
        {
			bind : {
				value : '{exchange}',
			},
			xtype: 'combobox',
			allowBlank:false,
			fieldLabel: 'Exchange',
			padding:'2 5',
			labelWidth:80,
			reference:'exchange',
			displayField: 'exchange',
			labelField: 'exchange',
			valueField: 'exchange',

			editable: false,
			listConfig:{
				getInnerTpl:function (displayField) {
					return '{exchange} {server}';
				}
			},

		},
      /*  {
            xtype: 'combobox',
            allowBlank:false,
            padding:'2 5',
            labelWidth:80,
            allowBlank:false,
            fieldLabel: 'Portfolio',
            reference:'portfolios',
            displayField: 'NameUser',
            valueField: 'PKID',
            store: {
                fields:['PKID', 'Name', 'User', 'UserId',
                    {
                        name: 'NameUser',
                        type: 'string',
                        convert: function( v, record ) {
                            return record.get( 'Name' ) + ' (' + record.get( 'User' )+')';
                        }
                    }],
                data: []
            },
           // bind: {
           //     value: '{rec.ClientId}'
           // },

            typeAhead: true,
            queryMode: 'local'
        },*/
        /// /Trade items
		{
			reference:'note',
			padding:'2 5',
			fieldLabel:'Note',
			xtype: 'textareafield',

			labelWidth:80,
			bind:{
				value: '{note}',
				fieldLabel: '{labelNote}'
			}
		}
	],
	buttons : [
		{
			cls: 'buyBtn',
			reference:'buyBtn',
			overCls: 'buyBtnOverStyle',
			pressedCls: 'buyBtnPressedStyle',
			margin:'0 0 10 0',
			scope: this.controller,
			//handler:'sendOrderBuy',
			bind:{
				text: '{labelBuy}'
			}

		},
		{
			cls: 'sellBtn',
			reference:'sellBtn',
			overCls: 'sellBtnOverStyle',
			pressedCls: 'sellBtnPressedStyle',
			margin:'0 50 10 0',
			bind:{
				text: '{labelSell}'
			},
			scope: this.controller,
		//	handler:'sendOrderSell'

		},
		{
			bind:{
				text: '{labelChange}'
			},
			reference:'changeBtn',
			scope: this.controller,
			hidden: true,
			align: 'center',
			handler:'changeOrder'

		}
	],


	initComponent:function () {
		var me = this;

			this.mixins.basewindow.setWinConfig({
					width: 280,
					height: 410,
					title: STRINGS.get('order'),
					iconCls: 'icon-order',
					animCollapse: false,
					//bodyStyle:'background-color:#fffccc',
					border: false,
					needSnapshot: false,
					showLoading: false,
					resizable: false,
					layoutable: false,
					layout: 'fit',
					tools: [{
						type: 'refresh',
						tooltip: 'Refresh form Data',
						handler: 'showLogWin'
					}]
				}
			);


		this.callParent(arguments);


	}


});

