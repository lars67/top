/**
 * Created by Victor on 12.07.2015.
 */
Ext.define('top.view.option.OptionModel', {
    extend: 'Ext.app.ViewModel',
    alias: 'viewmodel.option',
    fields:[
        //'bid', 'ask', 'lastPrice','volume','change','percentChange', 'openInterest', 'impliedVolatility'],
        /*

         */
        {name:"Bid", dataIndex:"call_bid"},
        {name:"Ask", dataIndex:"call_ask"},
        {name:"Last", dataIndex:"call_lastPrice"},
        {name:"Own", dataIndex:"call_own"},
        {name:"Volume", dataIndex:"call_volume"},
        {name:"Change", dataIndex:"call_change"},
        {name:"Percent Change", dataIndex:"call_percentChange"},
        {name:"Open Interest", dataIndex: "call_openInterest"},
        {name:"Implied Volatility", dataIndex: "call_impliedVolatility"},
        {name:"Theoretical", dataIndex: "call_theor"},
        {name:"Theor(Bid)", dataIndex: "call_theorb"},
        {name:"Theor(Ask)", dataIndex: "call_theora"},
        {name:"Theor(Last)", dataIndex: "call_theorl"},
        {name:"Theor(Own)", dataIndex: "call_theoro"},
        {name:"IV bid", dataIndex: "call_theorvb"},
        {name:"IV ask", dataIndex: "call_theorva"},
        {name:"IV last", dataIndex: "call_theorvl"},
        {name:"Delta", dataIndex: "call_delta"},
        {name:"Gamma", dataIndex: "call_gamma"},
        {name:"Theta", dataIndex: "call_theta"},
        {name:"Vega", dataIndex: "call_vega"},
        {name:"Rho", dataIndex: "call_rho"},

        {name:"Strike", dataIndex: "strike"},
        {name:"Bid", dataIndex:"put_bid"},
        {name:"Ask", dataIndex:"put_ask"},
        {name:"Last", dataIndex:"put_lastPrice"},
        {name:"Volume", dataIndex:"put_volume"},
        {name:"Change", dataIndex:"put_change"},
        {name:"Percent Change", dataIndex:"put_percentChange"},
        {name:"Open Interest", dataIndex: "put_openInterest"},
        {name:"Implied Volatility", dataIndex: "put_impliedVolatility"},
        {name:"Theoretical(p)", dataIndex: "put_theor"},
        {name:"Theor(Bid)(p)", dataIndex: "put_theorb"},
        {name:"Theor(Ask)(p)", dataIndex: "put_theora"},
        {name:"Theor(Last)(p)", dataIndex: "put_theorl"},
        {name:"Theor(Own)(p)", dataIndex: "put_theoro"},
        {name:"IV bid(p)", dataIndex: "put_theorvb"},
        {name:"IV ask(p)", dataIndex: "put_theorva"},
        {name:"IV last(p)", dataIndex: "put_theorvl"},
        {name:"Delta(p)", dataIndex: "put_delta"},
        {name:"Gamma(p)", dataIndex: "put_gamma"},
        {name:"Theta(p)", dataIndex: "put_theta"},
        {name:"Vega(p)", dataIndex: "put_vega"},
        {name:"Rho(p)", dataIndex: "put_rho"},

    ],
    visibleColumns:["call_bid", "call_ask", "call_lastPrice", "call_volume", "call_change", "call_percentChange", "call_openInterest", "call_impliedVolatility",
        "strike",
        "put_bid", "put_ask", "put_lastPrice", "put_volume", "put_change", "put_percentChange", "put_openInterest", "put_impliedVolatility"],

        stores: {
        /*
        A declaration of Ext.data.Store configurations that are first processed as binds to produce an effective
        store configuration. For example:

        users: {
            model: 'Option',
            autoLoad: true
        }
        */
    },

    data: {
        /* This object holds the arbitrary data that populates the ViewModel and is then available for binding. */
    }
});