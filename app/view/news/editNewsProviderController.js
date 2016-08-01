Ext.define('top.view.news.editNewsProviderController', {
	extend: 'Ext.app.ViewController',
	alias: 'controller.editnews',
	requires: ['top.model.CountriesModel'],

	init: function() {
		var me = this,
			view = me.getView(),
			serverFiles = top.app.getController("MainController").serverFiles,
			countriesList = me.lookupReference('countries'),
			countryStore = Ext.create('Ext.data.Store', {
				model:'top.model.CountriesModel',
				data : serverFiles.countriesRegions,
				sorters: 'countryName',
			});
		countriesList.setStore(countryStore);
		var viewModel = me.getViewModel();
		if (me.view.providerRecord){
			viewModel.set('record', _.clone(me.view.providerRecord.data));
		}
		/*if (me.view.providerRecord) {
		 var data = me.view.providerRecord.data;
		 viewModel.record = data;
		 viewModel.set("active2", data.Active);
		 viewModel.set("symbol", data.Symbol);
		 viewModel.set("name", data.FullName);
		 viewModel.set("countryName", data.CountryName);
		 viewModel.set("url", data.NewsSource);
		 }*/
		viewModel.set("labelSymbol", STRINGS.get('symbol'));
		viewModel.notify();
		Ext.defer( function(){
			me.view.up('window').setTitle(me.view.providerRecord ?
				STRINGS.get( 'updateProvider') + ' ' + me.view.providerRecord.data.Symbol :
				STRINGS.get('newProvider'));

		}, 500);
	},

	onFormCancel: function(){
		var form = this.view.getForm();
		form.reset();
		this.view.up('window').close();
	},
	onFormSubmit: function(){
		var me = this,
			viewModel = me.getViewModel(),
			provider = viewModel.get('record'),
			form = this.view.getForm();
			if (form.isValid()) {
				/*var provider = {
					Symbol: viewModel.get("symbol"),
					FullName: viewModel.get("name"),
					CountryName: viewModel.get("countryName"),
					NewsSource: viewModel.get("url"),
					Active: viewModel.get("active")
				}*/
				if (!me.view.providerRecord) {

					provider.Region = me.lookupReference('countries').getSelectedRecord().data.region;
				}
				var err = me.view.newsprovider.addProvider(provider, me.view.providerRecord)
				if (!err) {
					me.view.up('window').close();
				} else {
					Ext.MessageBox.show({
						title: 'Error',
						msg: err,
						buttons: Ext.MessageBox.OK,
						icon: Ext.MessageBox.ERROR,    // иконка мб {ERROR,INFO,QUESTION,WARNING}
						width: 300
					});

				}
			}
	}



});