Ext.define('top.view.news.editNewsProvider', {
	extend: 'Ext.form.Panel',
	requires: [
		'top.view.news.editNewsProviderController'
		//'top.view.news.editNewsProviderModel',
	],
	xtype: 'form-editnews',
	controller: 'editnews',
	viewModel: {
		data: {
			record:{}

		}
	},
	mixins: {
		basewindow : 'top.mixins.BaseWindow'
	},
	frame: true,
	bodyPadding: 10,

	fieldDefaults: {
		labelAlign: 'right',
		labelWidth: 85,
		msgTarget: 'side'
	},
	defaultType: 'textfield',
	defaults: {
		anchor: '100%'
	},


	items:[
		{
			fieldLabel: 'Provider',
			emptyText: 'Provider',
			reference: 'symbol',
			allowBlank: false,
			bind : {
				value : '{record.Symbol}',
				fieldLabel : '{labelSymbol}'
			}
		},
		{
			fieldLabel: 'Active',
			xtype: 'checkboxfield',
			reference: 'active',
			bind :{
				value :'{record.Active}'
			}
		},

		{
			fieldLabel: 'Full Name',
			emptyText: 'Full Name',
			reference: 'name',
			xtype: 'textarea',
			allowBlank: false,
			bind : {
				value : '{record.FullName}'
			}
		}, {
			fieldLabel: 'URL',
			emptyText: 'URL',
			reference: 'url',
			allowBlank: false,
			vtype: 'url',
			bind : {
				value : '{record.NewsSource}'
			},
			xtype: 'textfield',
			name: 'URL'
		}, {
			xtype: 'combobox',
			fieldLabel: 'Country',
			reference: 'countries',
			//id: 'countries',
			valueField: 'countryName',
			displayField: 'countryName',
			allowBlank: false,
			bind : {
				value : '{record.CountryName}'
			},
			listConfig:{
				width:300,
				getInnerTpl:function () {
					return '<div style="overflow:hidden"><div style="background:url('+CONTROLLER.resourcePath+'/Images/Flags/16x16/{countryName}.png) left center no-repeat;padding-left:18px;float:left;overflow:hidden;white-space:nowrap; width:100px">{countryName}</div></div>';
				}
			},

			typeAhead: true,
			queryMode: 'local',
			emptyText: 'Select a country...'
		}],
	buttons: [{
		text: 'Cancel',
		handler: 'onFormCancel'
	}, {
		text: 'Save',
		handler: 'onFormSubmit'
	}],

	initComponent: function() {
		var me = this;
		this.mixins.basewindow.setWinConfig({
			title:'',
			id:'radarlite-editnewsprovider-' + Math.round(1000*Math.random()),
			iconCls:'icon-news',
			width:360,
			height:280,
			animCollapse:false,
			border:false,
			layoutable:true,
			showLoading:true,
			layout:'fit',
			needSnapshot:false,
			showLoading:false



		});

		this.callParent(arguments);
	}




	});