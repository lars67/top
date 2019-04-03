Ext.define('top.view.order.orderWinModel', {
	extend: 'Ext.app.ViewModel',
	alias: 'viewmodel.order-orderwin',
	data: {
		name: 'Radarlite',
		tif : '0',
		type : '2',
		state: '2',
		note : '',
		fee: 2,
        currency: 'EUR',
		handlInst:1,
		exchange:'XTRA',
        orderTypes : [// OrdType <40> field
            {label:"Market", value:"1"},
            {label:"Limit", value:"2"},
            {label:"Stop", value:"3"},
            {label:"Market to limit", value:"5"}
        ],
		tradeTypes : [
            {value:"50",label:"Regular Trade"},
            {value:"101", label:"Stock Loan"},
            {value:"102", label:"Dividend"},
            {value:"103", label:"Cashe Flow"},
            {value:"104", label:"Portfolio correction"},
            {value:"105", label:"Contract correction"},
            {value:"106", label:"Underlying correction"}

/*
                <value id="1" description="Market"/>
                <value id="2" description="Limit"/>
                <value id="3" description="Stop"/>
                <value id="4" description="Stop limit"/>
                <value id="5" description="Market to limit"/>
                <value id="10" description="Care"/>
               <value id="50" description="Regular Trade"/>
                <value id="51" description="Block Trade"/>
                <value id="52" description="EFP Trade"/>
                <value id="53" description="Transfer Trade"/>
                <value id="54" description="Late Trade"/>
                <value id="55" description="T Trade"/>
                <value id="56" description="WAP Trade"/>
                <value id="57" description="Bunched Trade"/>
                <value id="58" description="Late bunched Trade"/>
                <value id="59" description="Prior Reference Price Trade"/>
                <value id="60" description="OTC Trade"/>
               <value id="101" description="Stock Loan"/>
               <value id="102" description="Dividend"/>
               <value id="103" description="Cashe Flow"/>
               <value id="104" description="Portfolio correction"/>
               <value id="105" description="Contract correction"/>
               <value id="106" description="Underlying correction"/>*/

        ],
		orderStates : [
			{label:"Inactive", value:"1"},
			{label:"Exchange", value:"2"}
		],
		tifs: [
			{label:"DAY", value:"0"},
			{label:"GOOD TILL CANCEL", value:"1"},
			{label:"IMMEDIATE_OR_CANCEL", value:"3"},
			{label:"FILL OR KILL", value:"4"},
			{label:"GOOD TILL DATE", value:"6"},
			{label:"BOOK OR CANCEL", value:"B"}
		],
		tifsShort: [
			{label:"DAY", value:"0"},
			{label:"GTC", value:"1"}
		],
		defaultVolume: 100,
		noRecord : true,
		transactionStates: {
			"1":"Inactive",
			"2":"Exchange",
			"4":"Offline",
			"5":"New order",
			"6":"Partially",
			"7":"Filled",
			"8":"Done for day",
			"9":"Canceled",
			"10":"Replaced",
			"11":"Pending cancel",
			"12":	"Stopped",
			"13":	"Rejected",
			"14":	"Suspened",
			"15":	"Pending new",
			"16":	"Calculated",
			"17":	"Expired",
			"18":	"Accepted for bidding",
			"19":	"Pending replace",
			"20":	"Accepted",
			"21":	"Working",
			"50":	"Trade",
			"51":	"Deleted trade",
			"52":	"Verified trade"
		},
     //   ows_vol_id : "ows_vol"+ Math.round(10000*Math.random()),
      //  ows_price_id:"ows_price"+ Math.round(10000*Math.random())

    },
	formulas: {
		no_gtd : {
			get: function (get) {
				return get('tif') != 6;
			}
		}

	}

});
