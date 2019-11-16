Ext.define("top.view.login.SignIn",{
  "extend": "Ext.panel.Panel",
  requires: [
    'Ext.layout.container.Center',
    'top.view.login.SignInController',
    'Ext.form.Panel',
    'Ext.button.Button',
    'Ext.form.field.Text'
  ],

  alias: 'widget.login',
 "controller": "login-signin",
  layout: 'center',
  bodyCls:'body_bkg',
  items: [{
    title: 'Register',
    width: 320,
    defaultType: 'textfield',
    bodyPadding: 10,
    xtype: 'form',
    reference: 'signinForm',
    items: [
      {
        xtype: 'displayfield',
        name: 'displayfield1',
        fieldLabel: '',
        labelWidth:0,
        reference: 'error',
        hidden: true
      },
      {
        xtype: 'textfield',
        name: 'login',
        //bind: '{login}',
        fieldLabel: 'Login',
        msgTarget: 'under',
        reference: 'login',
        allowBlank: false,
        enableKeyEvents: true,
        listeners: {
          keypress : 'clearErrorText'
        }

      },
    {
      xtype: 'textfield',
      name: 'name',
      fieldLabel: 'First Name',
      allowBlank: false,
      enableKeyEvents: true,
      msgTarget: 'under',
      listeners: {
        keypress : 'clearErrorText'
      }
    },
      {
        xtype: 'textfield',
        name: 'second_name',
        fieldLabel: 'Last Name',
        allowBlank: false,
        enableKeyEvents: true,
        listeners: {
          keypress : 'clearErrorText'
        }
      },
      {
        xtype: 'textfield',
        allowBlank: false,
        reference: 'pwd',
        fieldLabel: 'Password',
        name: 'pwd',
        itemId: 'pwd',
        emptyText: '',
        msgTarget: 'under',
        minLength: 8,
        inputType: 'password',
        listeners: {
          keypress : 'clearErrorText',
          validitychange: 'validateField',
          blur: 'validateField'
        }
      }, {
        xtype: 'textfield',
        allowBlank: false,
        reference: 'pwd2',
        fieldLabel: 'Repeat Password',
        name: 'pwd2',
        minLength: 8,
        emptyText: '',
        inputType: 'password',
        initialPassField: 'pwd',
        msgTarget: 'under',
        vtype: 'password',
        listeners: {
          keypress : 'clearErrorText',

        }
      },
      , {
        xtype: 'textfield',
        allowBlank: false,
        reference: 'mail',
        fieldLabel: 'EMail',
        name: 'mail',
        regex: new RegExp("^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$", "i"),

        msgTarget: 'under',
        emptyText: '',
        inputType: 'email',
        listeners: {
          keypress : 'clearErrorText',
         }
      }, {
        xtype: 'combobox',
        fieldLabel: 'Country',
        reference: 'country_id',
        name: 'country_id',
        valueField: 'countryCode',
        displayField: 'countryName',
        inputAttrTpl:'autocomplete = "roff"',
        msgTarget: 'under',
        allowBlank: false,
        listConfig: {
          getInnerTpl: function () {
            return '<div style="overflow:hidden"><div style="background:url(' + CONTROLLER.resourcePath + '/Images/Flags/16x16/{countryName}.png) left center no-repeat;padding-left:18px;float:left;overflow:hidden;white-space:nowrap; width:100px">{countryName}</div></div>';
          }
        },
        typeAhead: false,
        editable: false,
        queryMode: 'local',
        emptyText: 'Select a country...'
      }
    ],

    buttons: [
      { text:'Register',
        listeners: {
          click: 'onSignInClick'
        }
      },
    ],
    beforeshow: 'beforeShowListener',
    activate: 'beforeShowListener'

  }],

  initComponent: function() {
    var me = this;
    Ext.util.Cookies.clear("user_login");
    localStorage.removeItem('user-token');
    this.callParent();

  var countriesList = this.controller.lookupReference('country_id');
    Ext.Ajax.request({
      url:CONTROLLER.dataPath+'/countries.json',
        method:'GET',
        disableCaching:false,
        success:function (response) {
          var values = Ext.decode(response.responseText),
            countryStore = Ext.create('Ext.data.Store', {
              model:'top.model.CountriesModel',
              data : values,
              sorters: 'countryName'})
          countriesList.setStore(countryStore);
        },
        failure:function (response, opts) {
         Ext.MessageBox.show('Imposible to load countries');
      }
    });
  }

});
/*https://gist.github.com/bjanderson/075fadfccdd12623ab935e57eff58eb4*/
