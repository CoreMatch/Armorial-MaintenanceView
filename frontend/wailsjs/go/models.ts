export namespace models {
	
	export class Config {
	    upstream_url: string;
	    super_client_id: string;
	    super_client_secret: string;
	
	    static createFrom(source: any = {}) {
	        return new Config(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.upstream_url = source["upstream_url"];
	        this.super_client_id = source["super_client_id"];
	        this.super_client_secret = source["super_client_secret"];
	    }
	}
	export class ConfigHistoryItem {
	    version: string;
	    // Go type: time
	    timestamp: any;
	    filename: string;
	
	    static createFrom(source: any = {}) {
	        return new ConfigHistoryItem(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.version = source["version"];
	        this.timestamp = this.convertValues(source["timestamp"], null);
	        this.filename = source["filename"];
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class EndpointTemplate {
	    id: string;
	    name: string;
	    method: string;
	    path: string;
	    body: string;
	    description: string;
	
	    static createFrom(source: any = {}) {
	        return new EndpointTemplate(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.name = source["name"];
	        this.method = source["method"];
	        this.path = source["path"];
	        this.body = source["body"];
	        this.description = source["description"];
	    }
	}
	export class RawResponse {
	    status: number;
	    headers: Record<string, string>;
	    body: string;
	    duration_ms: number;
	    error: string;
	
	    static createFrom(source: any = {}) {
	        return new RawResponse(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.status = source["status"];
	        this.headers = source["headers"];
	        this.body = source["body"];
	        this.duration_ms = source["duration_ms"];
	        this.error = source["error"];
	    }
	}
	export class HistoryEntry {
	    id: number;
	    // Go type: time
	    timestamp: any;
	    method: string;
	    path: string;
	    request_body: string;
	    authenticated: boolean;
	    response: RawResponse;
	
	    static createFrom(source: any = {}) {
	        return new HistoryEntry(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.timestamp = this.convertValues(source["timestamp"], null);
	        this.method = source["method"];
	        this.path = source["path"];
	        this.request_body = source["request_body"];
	        this.authenticated = source["authenticated"];
	        this.response = this.convertValues(source["response"], RawResponse);
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class ProbeResult {
	    ok: boolean;
	    status: number;
	    body: string;
	    message: string;
	    error: string;
	
	    static createFrom(source: any = {}) {
	        return new ProbeResult(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.ok = source["ok"];
	        this.status = source["status"];
	        this.body = source["body"];
	        this.message = source["message"];
	        this.error = source["error"];
	    }
	}

}

