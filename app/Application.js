/**
 * The main application class. An instance of this class is created by app.js when it
 * calls Ext.application(). This is the ideal place to handle application launch and
 * initialization details.
 */
Ext.define('top.Application', {
    extend: 'Ext.app.Application',
    autoCreateViewport: false,
    requires: [
        'Ext.data.JsonP',
        'top.store.YahooLookupStore'
    ],

    name: 'top',

    controllers: [
        'MainController'
    ],

    stores: [
        // TODO: add global / shared stores here
      // 'top.store.YahooLookupStore'
    ],

    initViewport: function() {
        //this.setMainView(this.getViewportName());
        console.log('$$$$$$$$$$$$$$$$$$InitMainView');
    },


    launch: function () {
        // TODO - Launch the application

    },

    onAppUpdate: function () {
        /*Ext.Msg.confirm('Application Update', 'This application has an update, reload?',
            function (choice) {
                if (choice === 'yes') {
                    window.location.reload();
                }
            }
        );*/
    }
});
