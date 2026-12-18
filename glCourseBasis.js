//const { Vector } = require("sat");

// =====================================================
var gl;

// =====================================================
var mvMatrix = mat4.create();
var pMatrix = mat4.create();
var rotMatrix = mat4.create();
var distCENTER;
var lightPos = [0.0, 4.0, -3.0];
var DensityA = 1;
// =====================================================

var OBJ1 = null;
var PLANE = null;
var CUBE = null;
var LAND = null;
var PHONG = null;
var RIVER = null;
var LAMBERT = null;
var isWireframe = false;
var isTextured = false;
var isLandDisplay = false;
var isObjDisplay = false;
var isWaveDisplay = false;
var isCloudDisplay = false;
var selectedObj = null;
var isWaterDisplay = false;
var WAVE = null;
var CLOUD = null;
var isObstacleDisplay = true;
var OBSTACLE = null;

// =====================================================
// OBJET 3D, lecture fichier obj
// =====================================================

class objmesh {

	// --------------------------------------------
	constructor(objFname) {
		this.objName = objFname;
		this.shaderName = 'obj';
		this.loaded = -1;
		this.shader = null;
		this.mesh = null;
		
		loadObjFile(this);
		loadShaders(this);
	}

	// --------------------------------------------
	setShadersParams() {
		gl.useProgram(this.shader);

		this.shader.vAttrib = gl.getAttribLocation(this.shader, "aVertexPosition");
		gl.enableVertexAttribArray(this.shader.vAttrib);
		gl.bindBuffer(gl.ARRAY_BUFFER, this.mesh.vertexBuffer);
		gl.vertexAttribPointer(this.shader.vAttrib, this.mesh.vertexBuffer.itemSize, gl.FLOAT, false, 0, 0);

		this.shader.nAttrib = gl.getAttribLocation(this.shader, "aVertexNormal");
		gl.enableVertexAttribArray(this.shader.nAttrib);
		gl.bindBuffer(gl.ARRAY_BUFFER, this.mesh.normalBuffer);
		gl.vertexAttribPointer(this.shader.nAttrib, this.mesh.vertexBuffer.itemSize, gl.FLOAT, false, 0, 0);

		this.shader.rMatrixUniform = gl.getUniformLocation(this.shader, "uRMatrix");
		this.shader.mvMatrixUniform = gl.getUniformLocation(this.shader, "uMVMatrix");
		this.shader.pMatrixUniform = gl.getUniformLocation(this.shader, "uPMatrix");
	}
	
	// --------------------------------------------
	setMatrixUniforms() {
		mat4.identity(mvMatrix);
		mat4.translate(mvMatrix, distCENTER);
		mat4.multiply(mvMatrix, rotMatrix);
		gl.uniformMatrix4fv(this.shader.rMatrixUniform, false, rotMatrix);
		gl.uniformMatrix4fv(this.shader.mvMatrixUniform, false, mvMatrix);
		gl.uniformMatrix4fv(this.shader.pMatrixUniform, false, pMatrix);
	}
	
	// --------------------------------------------
	draw() {
		if(this.shader && this.loaded==4 && this.mesh != null) {
			this.setShadersParams();
			this.setMatrixUniforms();
			gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.mesh.indexBuffer);
			gl.drawElements(gl.TRIANGLES, this.mesh.indexBuffer.numItems, gl.UNSIGNED_INT, 0);
		}
	}
}

class land{
		
	// --------------------------------------------
	constructor() {
		this.shaderName='land';
		this.loaded=-1;
		this.shader=null;
		this.initAll();
	}

		
	// --------------------------------------------
	initAll() {
		var img = new Image();
		img.src = "heightmap/texture2.png"; //heighMap
		img.onload = () => {

            this.buildTerrain(img.width, img.height);
			this.initHeighMap(img)
		};

		var img2 = new Image();
		img2.src = "texture/snow.jpg"; //texture
		img2.onload = () => {

			this.initTexture(img2)
		};
		loadShaders(this);
	}
	

	// --------------------------------------------
	buildTerrain(width, height){

		var terrainSize = 3.0;
		var vertices = [];
		var indices = [];

		var textures = [];
		for(var z = 0; z < height; z++){
			for(var x = 0; x < width; x++){
				var xPos = (x / (width - 1)) * terrainSize - (terrainSize / 2.0);
				var zPos = (z / (height - 1)) * terrainSize - (terrainSize / 2.0);
				vertices.push(xPos, zPos, 0.0);

				var u = x / (width - 1);  
                var v = z / (height - 1); 
                
                textures.push(u, v);
			}
		}

		for(var z = 0; z < height-1; z++){
			for(var x = 0; x < width-1; x++){
				var topLeft = (z * width + x);
				var topRight = (z * width + x) +1;
				var bottomLeft = ((z + 1) * width + x);
				var bottomRight = ((z + 1)  * width + x) +1;

				indices.push(topLeft, bottomRight,  bottomLeft);
				indices.push(topLeft, topRight, bottomRight);
			}
		}


		this.vBuffer = gl.createBuffer();
		gl.bindBuffer(gl.ARRAY_BUFFER, this.vBuffer);
		gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW);
		this.vBuffer.itemSize = 3;
		this.vBuffer.numItems = vertices.length;

		this.iBuffer = gl.createBuffer();
		gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.iBuffer);
		gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(indices), gl.STATIC_DRAW);
		this.iBuffer.numItems = indices.length;

		this.tBuffer = gl.createBuffer();
		gl.bindBuffer(gl.ARRAY_BUFFER, this.tBuffer);
		gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(textures), gl.STATIC_DRAW);
		this.tBuffer.itemSize = 2;
		this.tBuffer.numItems = textures.length;
	}
	
	// --------------------------------------------
	setShadersParams() {
		gl.useProgram(this.shader);

		this.shader.vAttrib = gl.getAttribLocation(this.shader, "aVertexPosition");//
		this.shader.vAttribP = gl.getAttribLocation(this.shader, "aVertexNormal");//
		this.shader.vAttribT = gl.getAttribLocation(this.shader, "aTexCoords");//


		this.shader.pMatrixUniform = gl.getUniformLocation(this.shader, "uProjectionMatrix");//
		this.shader.mvMatrixUniform = gl.getUniformLocation(this.shader, "uModelViewMatrix");//
		this.shader.uNormalMatrix = gl.getUniformLocation(this.shader, "uNormalMatrix");
		this.shader.uLightPos = gl.getUniformLocation(this.shader, "uLightPos");//

		this.shader.uNormalizing = gl.getUniformLocation(this.shader, "uNormalizing");//
		this.shader.uMaterialColor = gl.getUniformLocation(this.shader, "uMaterialColor");//
		this.shader.uMaterialSpecular = gl.getUniformLocation(this.shader, "uMaterialSpecular");//
		this.shader.uMaterialShininess = gl.getUniformLocation(this.shader, "uMaterialShininess");//
		
		this.shader.uLightSpecular = gl.getUniformLocation(this.shader, "uLightSpecular");//
		this.shader.uLighting = gl.getUniformLocation(this.shader, "uLighting");//
		this.shader.uLightColor = gl.getUniformLocation(this.shader, "uLightColor");//
		this.shader.uAmbiantLight = gl.getUniformLocation(this.shader, "uAmbiantLight");//

		this.shader.uTextureUnit = gl.getUniformLocation(this.shader, "uTextureUnit");
		this.shader.uHeightMap = gl.getUniformLocation(this.shader, "uHeightMap");
		this.shader.uTexturing = gl.getUniformLocation(this.shader, "uTexturing");

		this.shader.terrain = gl.getUniformLocation(this.shader, "terrain");

		gl.enableVertexAttribArray(this.shader.vAttrib);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.vBuffer);
        gl.vertexAttribPointer(this.shader.vAttrib, this.vBuffer.itemSize, gl.FLOAT, false, 0, 0);

		gl.enableVertexAttribArray(this.shader.vAttribT);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.tBuffer);
        gl.vertexAttribPointer(this.shader.vAttribT, this.tBuffer.itemSize, gl.FLOAT, false, 0, 0);


		mat4.identity(mvMatrix);
		mat4.translate(mvMatrix, distCENTER);
		mat4.multiply(mvMatrix, rotMatrix);

		gl.uniformMatrix4fv(this.shader.pMatrixUniform, false, pMatrix);
        gl.uniformMatrix4fv(this.shader.mvMatrixUniform, false, mvMatrix);

		var normalMatrix = mat3.create();
        mat4.toInverseMat3(mvMatrix, normalMatrix);
        mat3.transpose(normalMatrix);
        gl.uniformMatrix3fv(this.shader.uNormalMatrix, false, normalMatrix);


		gl.uniform1i(this.shader.uLighting, true); // lumiere ?
		gl.uniform1i(this.shader.uTextureUnit, 1);
		gl.uniform1i(this.shader.uTexturing, isTextured); // text ??


		gl.uniform4fv(this.shader.uMaterialSpecular, [.3, .3, .3,1.0]); 
		gl.uniform1i(this.shader.terrain, 1);
		gl.uniform1i(this.shader.uHeightMap, 0);

		gl.uniform4fv(this.shader.uMaterialSpecular, [.3, .3, .3,1.0]); 
        gl.uniform1f(this.shader.uMaterialShininess, 10.0);

		gl.uniform1i(this.shader.uNormalizing, 1);
		gl.uniform4fv(this.shader.uLightSpecular, [.5, .5, .5, 1.0]);
		gl.uniform3fv(this.shader.uLightPos, lightPos);     // Position de la lumière
		gl.uniform4fv(this.shader.uAmbiantLight, [0.2, 0.2, 0.2, 1.0]);
		gl.uniform4fv(this.shader.uLightColor, [0.8, 0.8, 0.8, 1.0]);

	}

	// --------------------------------------------
	initTexture(texturePath)
	{
		this.textureTerrain = gl.createTexture();
		gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
		gl.bindTexture(gl.TEXTURE_2D, this.textureTerrain);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, texturePath);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
		gl.activeTexture(gl.TEXTURE1);	
	}

	initHeighMap(img)
	{
		this.heighMap = gl.createTexture();
		gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
		gl.bindTexture(gl.TEXTURE_2D, this.heighMap);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
		gl.activeTexture(gl.TEXTURE0);
	}

	// --------------------------------------------
	draw() {
		if(this.shader && this.loaded==4 && this.vBuffer) {
			this.setShadersParams();

			gl.activeTexture(gl.TEXTURE0);
			gl.bindTexture(gl.TEXTURE_2D, this.heighMap);

			gl.activeTexture(gl.TEXTURE1);
			gl.bindTexture(gl.TEXTURE_2D, this.textureTerrain);

			gl.uniform4fv(this.shader.uMaterialColor, [1.0, 1.0, 1.0, 1.0]); // Rouge
			gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.iBuffer);
			if(isWireframe){
				gl.drawElements(gl.LINE_STRIP, this.iBuffer.numItems, gl.UNSIGNED_INT, 0); // fils de fers
			}
			else{
				gl.drawElements(gl.TRIANGLES, this.iBuffer.numItems, gl.UNSIGNED_INT, 0);				
			}
			
		
		}
	}

}

// =====================================================
// PLAN 3D, Support géométrique
// =====================================================

class plane {
	
	// --------------------------------------------
	constructor() {
		this.shaderName='plane';
		this.loaded=-1;
		this.shader=null;
		this.initAll();
	}
		
	// --------------------------------------------
	initAll() {
		var size=1.0;
		var vertices = [
			-size, -size, 0.1,
			 size, -size, 0.1,
			 size, size, 0.1,
			-size, size, 0.1
		];

		var texcoords = [
			0.0,0.0,
			0.0,1.0,
			1.0,1.0,
			1.0,0.0
		];

		this.vBuffer = gl.createBuffer();
		gl.bindBuffer(gl.ARRAY_BUFFER, this.vBuffer);
		gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW);
		this.vBuffer.itemSize = 3;
		this.vBuffer.numItems = 4;

		this.tBuffer = gl.createBuffer();
		gl.bindBuffer(gl.ARRAY_BUFFER, this.tBuffer);
		gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(texcoords), gl.STATIC_DRAW);
		this.tBuffer.itemSize = 2;
		this.tBuffer.numItems = 4;

		loadShaders(this);
	}
	
	
	// --------------------------------------------
	setShadersParams() {
		gl.useProgram(this.shader);

		this.vao = gl.createVertexArray();
        gl.bindVertexArray(this.vao);

		this.shader.vAttrib = gl.getAttribLocation(this.shader, "aVertexPosition");
		gl.enableVertexAttribArray(this.shader.vAttrib);
		gl.bindBuffer(gl.ARRAY_BUFFER, this.vBuffer);
		gl.vertexAttribPointer(this.shader.vAttrib, this.vBuffer.itemSize, gl.FLOAT, false, 0, 0);

		this.shader.tAttrib = gl.getAttribLocation(this.shader, "aTexCoords");
		gl.enableVertexAttribArray(this.shader.tAttrib);
		gl.bindBuffer(gl.ARRAY_BUFFER, this.tBuffer);
		gl.vertexAttribPointer(this.shader.tAttrib,this.tBuffer.itemSize, gl.FLOAT, false, 0, 0);

		this.shader.pMatrixUniform = gl.getUniformLocation(this.shader, "uPMatrix");
		this.shader.mvMatrixUniform = gl.getUniformLocation(this.shader, "uMVMatrix");

		mat4.identity(mvMatrix);
		mat4.translate(mvMatrix, distCENTER);
		mat4.multiply(mvMatrix, rotMatrix);

		gl.uniformMatrix4fv(this.shader.pMatrixUniform, false, pMatrix);
		gl.uniformMatrix4fv(this.shader.mvMatrixUniform, false, mvMatrix);

		gl.bindVertexArray(null);
	}

	// --------------------------------------------
	draw() {
		if(this.shader && this.loaded==4) {		
			this.setShadersParams();
			gl.bindVertexArray(this.vao);
			gl.drawArrays(gl.TRIANGLE_FAN, 0, this.vBuffer.numItems);
			gl.drawArrays(gl.LINE_LOOP, 0, this.vBuffer.numItems);
		}
	}

}

class river {
	
	// --------------------------------------------
	constructor() {
		this.shaderName='river';
		this.loaded=-1;
		this.shader=null;
		this.texture = null;
		this.bumpmap = null;
		this.initAll();
	}

	loadTexture(src)
	{
		var texImage = new Image();
		var texture = gl.createTexture();

		texImage.onload = function () {
			gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
			gl.bindTexture(gl.TEXTURE_2D, texture);
			gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, texImage);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
			gl.activeTexture(gl.TEXTURE0);
			gl.bindTexture(gl.TEXTURE_2D, null);
		};
		texImage.src = src;
		return texture;
	}

	initTexture(){
		this.texture = this.loadTexture("texture/river.jpg");
		this.bumpmap = this.loadTexture("bumpmap/river_normal.jpg")
	}
		
	// --------------------------------------------
	initAll() {
		var size=1.0;
		var vertices = [
			-size, -size, 0.1,
			 size, -size, 0.1,
			 size, size, 0.1,
			-size, size, 0.1
		];

		var texcoords = [
			0.0,0.0,
			0.0,1.0,
			1.0,1.0,
			1.0,0.0
		];


		this.vBuffer = gl.createBuffer();
		gl.bindBuffer(gl.ARRAY_BUFFER, this.vBuffer);
		gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW);
		this.vBuffer.itemSize = 3;
		this.vBuffer.numItems = 4;

		this.tBuffer = gl.createBuffer();
		gl.bindBuffer(gl.ARRAY_BUFFER, this.tBuffer);
		gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(texcoords), gl.STATIC_DRAW);
		this.tBuffer.itemSize = 2;
		this.tBuffer.numItems = 4;

		loadShaders(this);
		this.initTexture()
	}
	
	
	// --------------------------------------------
	setShadersParams() {
		gl.useProgram(this.shader);

		this.shader.vAttrib = gl.getAttribLocation(this.shader, "aVertexPosition");//
		gl.enableVertexAttribArray(this.shader.vAttrib);
		gl.bindBuffer(gl.ARRAY_BUFFER, this.vBuffer);
		gl.vertexAttribPointer(this.shader.vAttrib, this.vBuffer.itemSize, gl.FLOAT, false, 0, 0);

		this.shader.tAttrib = gl.getAttribLocation(this.shader, "aTexCoords");//
		gl.enableVertexAttribArray(this.shader.tAttrib);
		gl.bindBuffer(gl.ARRAY_BUFFER, this.tBuffer);
		gl.vertexAttribPointer(this.shader.tAttrib,this.tBuffer.itemSize, gl.FLOAT, false, 0, 0);
		
		this.shader.pMatrixUniform = gl.getUniformLocation(this.shader, "uPMatrix");//
		this.shader.mvMatrixUniform = gl.getUniformLocation(this.shader, "uMVMatrix");//

		this.shader.uNormalMatrix = gl.getUniformLocation(this.shader, "uNormalMatrix");//
		this.shader.uNormalizing = gl.getUniformLocation(this.shader, "uNormalizing");//
		this.shader.uMaterialColor = gl.getUniformLocation(this.shader, "uMaterialColor");//
		this.shader.uTexturing = gl.getUniformLocation(this.shader, "uTexturing");//

		this.shader.uLightPos = gl.getUniformLocation(this.shader, "uLightPos");//
		this.shader.uLightColor = gl.getUniformLocation(this.shader, "uLightColor");//
		this.shader.uAmbiantLight = gl.getUniformLocation(this.shader, "uAmbiantLight");//
		this.shader.uLighting = gl.getUniformLocation(this.shader, "uLighting");//

		this.shader.uTextureUnit = gl.getUniformLocation(this.shader, "uTextureUnit");
		this.shader.uSampler = gl.getUniformLocation(this.shader, "uSampler");

		this.shader.uLightSpecular = gl.getUniformLocation(this.shader, "uLightSpecular");//
		this.shader.uMaterialSpecular = gl.getUniformLocation(this.shader, "uMaterialSpecular");//
		this.shader.uMaterialShininess = gl.getUniformLocation(this.shader, "uMaterialShininess");//

		mat4.identity(mvMatrix);
		mat4.translate(mvMatrix, distCENTER);
		mat4.multiply(mvMatrix, rotMatrix);

		gl.uniformMatrix4fv(this.shader.pMatrixUniform, false, pMatrix);
		gl.uniformMatrix4fv(this.shader.mvMatrixUniform, false, mvMatrix);

		var normalMatrix = mat3.create();
        mat4.toInverseMat3(mvMatrix, normalMatrix);
        mat3.transpose(normalMatrix);
        gl.uniformMatrix3fv(this.shader.uNormalMatrix, false, normalMatrix);

		gl.uniform1i(this.shader.uNormalizing, 1);
		gl.uniform1i(this.shader.uTexturing, 1); // texture activation
		gl.uniform4fv(this.shader.uMaterialColor, [0.5, 0.5, 0.5, 1.0]);

		gl.uniform3fv(this.shader.uLightPos, lightPos);
		gl.uniform4fv(this.shader.uAmbiantLight, [0.05, 0.2, 0.3, 1.0]);
		gl.uniform4fv(this.shader.uLightColor, [0.9, 0.95, 1.0, 1.0])
		gl.uniform1i(this.shader.uTextureUnit, 0);
		gl.uniform1i(this.shader.uSampler, 1);
		gl.uniform1i(this.shader.uLighting, true);

		gl.uniform4fv(this.shader.uLightSpecular, [1.0, 1.0, 1.0, 1.0]);    
		gl.uniform4fv(this.shader.uMaterialSpecular, [1.0, 1.0, 1.0, 1.0]);
		gl.uniform1f(this.shader.uMaterialShininess, 200.0);

		gl.uniform1i(this.shader.uTextureUnit, 0);
		gl.activeTexture(gl.TEXTURE0);
		gl.bindTexture(gl.TEXTURE_2D, this.texture);

		gl.uniform1i(this.shader.uSampler, 1);
		gl.activeTexture(gl.TEXTURE1);
		gl.bindTexture(gl.TEXTURE_2D, this.bumpmap);
	}

	// --------------------------------------------
	draw() {
		if(this.shader && this.loaded==4) {		
			this.setShadersParams();
			
			gl.drawArrays(gl.TRIANGLE_FAN, 0, this.vBuffer.numItems);
			gl.drawArrays(gl.LINE_LOOP, 0, this.vBuffer.numItems);
		}
	}
}

class obstacle {
	constructor(xMin = -5.0, xMax = 5.0, yMin = 4.6, yMax = 5.2, zMin = -0.5, zMax = 1.0) {
		this.shaderName = 'obstacle';
		this.loaded = -1;
		this.shader = null;
		this.color = [0.55, 0.55, 0.55, 1.0];

		this.xMin = xMin;
		this.xMax = xMax;
		this.yMin = yMin;
		this.yMax = yMax;
		this.zMin = zMin;
		this.zMax = zMax;

		this.initAll();
	}

	initAll() {
		const x0 = this.xMin, x1 = this.xMax;
		const y0 = this.yMin, y1 = this.yMax;
		const z0 = this.zMin, z1 = this.zMax;

		const vertices = [
			x0, y0, z0,   x1, y0, z0,   x1, y0, z1,   x0, y0, z1,
			x1, y1, z0,   x0, y1, z0,   x0, y1, z1,   x1, y1, z1,
			x0, y0, z1,   x1, y0, z1,   x1, y1, z1,   x0, y1, z1,
			x0, y1, z0,   x1, y1, z0,   x1, y0, z0,   x0, y0, z0,
			x0, y1, z0,   x0, y0, z0,   x0, y0, z1,   x0, y1, z1,
			x1, y0, z0,   x1, y1, z0,   x1, y1, z1,   x1, y0, z1
		];

		const normals = [
			0, -1, 0,   0, -1, 0,   0, -1, 0,   0, -1, 0,
			0,  1, 0,   0,  1, 0,   0,  1, 0,   0,  1, 0,
			0,  0, 1,   0,  0, 1,   0,  0, 1,   0,  0, 1,
			0,  0, -1,  0,  0, -1,  0,  0, -1,  0,  0, -1,
			-1, 0, 0,  -1, 0, 0,   -1, 0, 0,   -1, 0, 0,
			 1, 0, 0,   1, 0, 0,    1, 0, 0,    1, 0, 0
		];

		const indices = [
			 0,  1,  2,   0,  2,  3,
			 4,  5,  6,   4,  6,  7,
			 8,  9, 10,   8, 10, 11,
			12, 13, 14,  12, 14, 15, 
			16, 17, 18,  16, 18, 19,
			20, 21, 22,  20, 22, 23
		];

		this.vBuffer = gl.createBuffer();
		gl.bindBuffer(gl.ARRAY_BUFFER, this.vBuffer);
		gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW);
		this.vBuffer.itemSize = 3;

		this.nBuffer = gl.createBuffer();
		gl.bindBuffer(gl.ARRAY_BUFFER, this.nBuffer);
		gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(normals), gl.STATIC_DRAW);
		this.nBuffer.itemSize = 3;

		this.iBuffer = gl.createBuffer();
		gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.iBuffer);
		gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);
		this.iBuffer.numItems = indices.length;

		loadShaders(this);
	}

	setShadersParams() {
		gl.useProgram(this.shader);

		this.shader.vAttrib = gl.getAttribLocation(this.shader, "aVertexPosition");
		gl.enableVertexAttribArray(this.shader.vAttrib);
		gl.bindBuffer(gl.ARRAY_BUFFER, this.vBuffer);
		gl.vertexAttribPointer(this.shader.vAttrib, this.vBuffer.itemSize, gl.FLOAT, false, 0, 0);

		this.shader.nAttrib = gl.getAttribLocation(this.shader, "aVertexNormal");
		gl.enableVertexAttribArray(this.shader.nAttrib);
		gl.bindBuffer(gl.ARRAY_BUFFER, this.nBuffer);
		gl.vertexAttribPointer(this.shader.nAttrib, this.nBuffer.itemSize, gl.FLOAT, false, 0, 0);

		this.shader.pMatrixUniform = gl.getUniformLocation(this.shader, "uPMatrix");
		this.shader.mvMatrixUniform = gl.getUniformLocation(this.shader, "uMVMatrix");
		this.shader.uNormalMatrix = gl.getUniformLocation(this.shader, "uNormalMatrix");
		this.shader.uLightPos = gl.getUniformLocation(this.shader, "uLightPos");
		this.shader.uColor = gl.getUniformLocation(this.shader, "uColor");

		mat4.identity(mvMatrix);
		mat4.translate(mvMatrix, distCENTER);
		mat4.multiply(mvMatrix, rotMatrix);

		gl.uniformMatrix4fv(this.shader.pMatrixUniform, false, pMatrix);
		gl.uniformMatrix4fv(this.shader.mvMatrixUniform, false, mvMatrix);

		var normalMatrix = mat3.create();
		mat4.toInverseMat3(mvMatrix, normalMatrix);
		mat3.transpose(normalMatrix);
		gl.uniformMatrix3fv(this.shader.uNormalMatrix, false, normalMatrix);

		gl.uniform3fv(this.shader.uLightPos, lightPos);
		gl.uniform4fv(this.shader.uColor, this.color);
	}

	draw() {
		if (this.shader && this.loaded == 4 && this.iBuffer) {
			this.setShadersParams();
			gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.iBuffer);
			gl.drawElements(gl.TRIANGLES, this.iBuffer.numItems, gl.UNSIGNED_SHORT, 0);
		}
	}
}


class wave {
	constructor(){
		this.shaderName='wave';
		this.loaded=-1;
		this.lambda = [3.0];
		this.orientation = 	[90.0];
		this.delta_profil = 0.34;
		this.ntiles = 1;
		this.start_time = performance.now();
		this.time = 0.0;
		this.debug = 0;
		this.initAll();
		this.profileMapTex = this.createProfileMapTexture(256, 128);
		this.enableReflection = true;
		this.enableDiffraction = true;
		this.reflectionStrength = 0.9;
		this.clipToBar = true;
		this.barA = [-5.0, -.3];
		this.barB = [.0, -.3];
	}
	createProfileMapTexture(width = 256, height = 128) {
		const data = new Float32Array(width * height * 2);

		for (let j = 0; j < height; j++) {
			const delta = j / (height - 1);

			for (let i = 0; i < width; i++) {
				const phi = (i / width) * 2.0 * Math.PI;
				const idx = (j * width + i) * 2;

				// Canal R : déplacement horizontal (Δx de la trochoïde)
				data[idx] = -delta * Math.sin(phi);
				// Canal G : déplacement vertical (Δz / hauteur)
				data[idx + 1] = delta * Math.cos(phi);
			}
		}

		const tex = gl.createTexture();
		gl.bindTexture(gl.TEXTURE_2D, tex);
		gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
		gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
		gl.texImage2D(
			gl.TEXTURE_2D,
			0,
			gl.RG16F,
			width,
			height,
			0,
			gl.RG,
			gl.FLOAT,
			data
		);

		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

		gl.bindTexture(gl.TEXTURE_2D, null);
		return tex;
	}
	loadTexture(src)
	{
		var texImage = new Image();
		var texture = gl.createTexture();

		texImage.onload = function () {
			gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
			gl.bindTexture(gl.TEXTURE_2D, texture);
			gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, texImage);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
			gl.generateMipmap(gl.TEXTURE_2D);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
			gl.activeTexture(gl.TEXTURE0);
			gl.bindTexture(gl.TEXTURE_2D, null);
		};
		texImage.src = src;
		return texture;
	}

	initTexture(){
		this.texture = this.loadTexture("texture/exemplar.png"); //l'image gaussienne 
		//this.bumpmap = this.loadTexture("bumpmap/river_normal.jpg")
	}

	initAll() {
		var size = 10.0; 
		var res = 240;  
		var vertices = [];
		var texcoords = [];
		var indices = [];

		for (var y = 0; y < res; y++) {
			for (var x = 0; x < res; x++) {
				var u = x / (res - 1);
				var v = y / (res - 1);

				var xPos = (u - 0.5) * size;
				var yPos = (v - 0.5) * size;

				vertices.push(xPos, yPos, 0.1);
				texcoords.push(u, v);
			}
		}

		for (var y = 0; y < res - 1; y++) {
			for (var x = 0; x < res - 1; x++) {
				var topLeft = y * res + x;
				var topRight = topLeft + 1;
				var bottomLeft = (y + 1) * res + x;
				var bottomRight = bottomLeft + 1;

				indices.push(topLeft, topRight, bottomRight);
				indices.push(topLeft, bottomRight, bottomLeft);
			}
		}

		// Buffer des positions
		this.vBuffer = gl.createBuffer();
		gl.bindBuffer(gl.ARRAY_BUFFER, this.vBuffer);
		gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW);
		this.vBuffer.itemSize = 3;
		this.vBuffer.numItems = vertices.length / 3;

		// Buffer des coordonnées de texture 
		this.tBuffer = gl.createBuffer();
		gl.bindBuffer(gl.ARRAY_BUFFER, this.tBuffer);
		gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(texcoords), gl.STATIC_DRAW);
		this.tBuffer.itemSize = 2;
		this.tBuffer.numItems = texcoords.length / 2;

		// Buffer des indices des triangles
		this.iBuffer = gl.createBuffer();
		gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.iBuffer);
		gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(indices), gl.STATIC_DRAW);
		this.iBuffer.numItems = indices.length;

		loadShaders(this);
		this.initTexture();
	}

	setShadersParams() {
		gl.useProgram(this.shader);

		this.shader.vAttrib = gl.getAttribLocation(this.shader, "aVertexPosition");//
		gl.enableVertexAttribArray(this.shader.vAttrib);
		gl.bindBuffer(gl.ARRAY_BUFFER, this.vBuffer);
		gl.vertexAttribPointer(this.shader.vAttrib, this.vBuffer.itemSize, gl.FLOAT, false, 0, 0);

		this.shader.tAttrib = gl.getAttribLocation(this.shader, "aTexCoords");//
		gl.enableVertexAttribArray(this.shader.tAttrib);
		gl.bindBuffer(gl.ARRAY_BUFFER, this.tBuffer);
		gl.vertexAttribPointer(this.shader.tAttrib,this.tBuffer.itemSize, gl.FLOAT, false, 0, 0);
		
		this.shader.pMatrixUniform = gl.getUniformLocation(this.shader, "uPMatrix");//
		this.shader.mvMatrixUniform = gl.getUniformLocation(this.shader, "uMVMatrix");//

		this.shader.uNormalMatrix = gl.getUniformLocation(this.shader, "uNormalMatrix");//
		this.shader.uNormalizing = gl.getUniformLocation(this.shader, "uNormalizing");//
		this.shader.uMaterialColor = gl.getUniformLocation(this.shader, "uMaterialColor");//
		this.shader.uTexturing = gl.getUniformLocation(this.shader, "uTexturing");//

		this.shader.uLightPos = gl.getUniformLocation(this.shader, "uLightPos");//
		this.shader.uLightColor = gl.getUniformLocation(this.shader, "uLightColor");//
		this.shader.uAmbiantLight = gl.getUniformLocation(this.shader, "uAmbiantLight");//
		this.shader.uLighting = gl.getUniformLocation(this.shader, "uLighting");//

		this.shader.uTextureUnit = gl.getUniformLocation(this.shader, "uTextureUnit");
		this.shader.uSampler = gl.getUniformLocation(this.shader, "uSampler");

		this.shader.uLightSpecular = gl.getUniformLocation(this.shader, "uLightSpecular");//
		this.shader.uMaterialSpecular = gl.getUniformLocation(this.shader, "uMaterialSpecular");//
		this.shader.uMaterialShininess = gl.getUniformLocation(this.shader, "uMaterialShininess");//

		this.shader.uLambda = gl.getUniformLocation(this.shader, "uLambda");
		this.shader.uOrientation = gl.getUniformLocation(this.shader, "uOrientation");
		this.shader.uDeltaProfil = gl.getUniformLocation(this.shader, "uDeltaProfil");
		this.shader.uNtiles = gl.getUniformLocation(this.shader, "uNtiles");
		this.shader.uT = gl.getUniformLocation(this.shader, "uT");
		this.shader.uNumWaves = gl.getUniformLocation(this.shader, "uNumWaves");

		gl.uniform1fv(this.shader.uLambda, this.lambda);
		gl.uniform1fv(this.shader.uOrientation, this.orientation);
		gl.uniform1f(this.shader.uDeltaProfil, this.delta_profil);
		gl.uniform1f(this.shader.uNtiles, this.ntiles);
		gl.uniform1i(this.shader.uNumWaves, this.lambda.length);

		this.time = (performance.now() - this.start_time) / 1000.0;
		gl.uniform1f(this.shader.uT, this.time);

		mat4.identity(mvMatrix);
		mat4.translate(mvMatrix, distCENTER);
		mat4.multiply(mvMatrix, rotMatrix);

		gl.uniformMatrix4fv(this.shader.pMatrixUniform, false, pMatrix);
		gl.uniformMatrix4fv(this.shader.mvMatrixUniform, false, mvMatrix);

		var normalMatrix = mat3.create();
        mat4.toInverseMat3(mvMatrix, normalMatrix);
        mat3.transpose(normalMatrix);
        gl.uniformMatrix3fv(this.shader.uNormalMatrix, false, normalMatrix);

		gl.uniform1i(this.shader.uNormalizing, 1);
		gl.uniform1i(this.shader.uTexturing, 0); // texture activation
		gl.uniform4fv(this.shader.uMaterialColor, [0.5, 0.5, 0.5, 1.0]);

		gl.uniform3fv(this.shader.uLightPos, lightPos);
		gl.uniform4fv(this.shader.uAmbiantLight, [0.05, 0.2, 0.3, 1.0]);
		gl.uniform4fv(this.shader.uLightColor, [0.9, 0.95, 1.0, 1.0])
		gl.uniform1i(this.shader.uTextureUnit, 0);
		gl.uniform1i(this.shader.uSampler, 1);
		gl.uniform1i(this.shader.uLighting, true);

		gl.uniform4fv(this.shader.uLightSpecular, [1.0, 1.0, 1.0, 1.0]);    
		gl.uniform4fv(this.shader.uMaterialSpecular, [1.0, 1.0, 1.0, 1.0]);
		gl.uniform1f(this.shader.uMaterialShininess, 200.0);

		gl.uniform1i(this.shader.uTextureUnit, 0);
		gl.activeTexture(gl.TEXTURE0);
		gl.bindTexture(gl.TEXTURE_2D, this.texture);

		// gl.uniform1i(this.shader.uSampler, 1);
		// gl.activeTexture(gl.TEXTURE1);
		// gl.bindTexture(gl.TEXTURE_2D, this.bumpmap);

		this.shader.uExemplar = gl.getUniformLocation(this.shader, "uExemplar");
		gl.uniform1i(this.shader.uExemplar, 0);
		gl.activeTexture(gl.TEXTURE0);
		gl.bindTexture(gl.TEXTURE_2D, this.texture);

		this.shader.uDebug = gl.getUniformLocation(this.shader, "DEBUG");
		gl.uniform1i(this.shader.uDebug, this.debug);

		this.shader.uProfileMap = gl.getUniformLocation(this.shader, "uProfileMap");

		gl.activeTexture(gl.TEXTURE2);
		gl.bindTexture(gl.TEXTURE_2D, this.profileMapTex);
		gl.uniform1i(this.shader.uProfileMap, 2);

		this.shader.uEnableReflection = gl.getUniformLocation(this.shader, "uEnableReflection");
		this.shader.uReflectionStrength = gl.getUniformLocation(this.shader, "uReflectionStrength");
		this.shader.uClipToBar = gl.getUniformLocation(this.shader, "uClipToBar");
		this.shader.uBarA = gl.getUniformLocation(this.shader, "uBarA");
		this.shader.uBarB = gl.getUniformLocation(this.shader, "uBarB");

		const obstacleActive = isObstacleDisplay && OBSTACLE !== null;

		gl.uniform1i(this.shader.uEnableReflection, (this.enableReflection && obstacleActive) ? 1 : 0);
		gl.uniform1f(this.shader.uReflectionStrength, this.reflectionStrength);
		gl.uniform1i(this.shader.uClipToBar, this.clipToBar ? 1 : 0);
		gl.uniform2fv(this.shader.uBarA, this.barA);
		gl.uniform2fv(this.shader.uBarB, this.barB);

		this.shader.uEnableDiffraction = gl.getUniformLocation(this.shader, "uEnableDiffraction");
		gl.uniform1i(this.shader.uEnableDiffraction, (this.enableDiffraction && obstacleActive) ? 1 :0);
	}

	draw() {
		if (this.shader && this.loaded == 4 && this.iBuffer) {
			this.setShadersParams();

			gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.iBuffer);
			if (isWireframe) {
				gl.drawElements(gl.LINE_STRIP, this.iBuffer.numItems, gl.UNSIGNED_INT, 0);
			} else {
				gl.drawElements(gl.TRIANGLES, this.iBuffer.numItems, gl.UNSIGNED_INT, 0);
			}
		}
	}
}

class cloud {
	constructor(){
		this.shader = null;
		this.loaded = -1;
		this.shaderName = 'cloud'

		this.density = 1.0;
		this.alt = 5.0;
		this.thickness = 5.0;

		// coord x, y, x, r (rayon), d (densité)
		this.spheres = [
			[0.50, 0.50, 0.45, 0.28, 0.85],
			[0.36, 0.48, 0.42, 0.19, 0.65],
			[0.64, 0.52, 0.44, 0.20, 0.65],
			[0.50, 0.50, 0.60, 0.19, 0.70],

			[0.22, 0.24, 0.45, 0.17, 0.75],
			[0.14, 0.26, 0.42, 0.11, 0.55],
			[0.28, 0.20, 0.51, 0.13, 0.60],

			[0.76, 0.74, 0.52, 0.18, 0.75],
			[0.83, 0.68, 0.48, 0.12, 0.55],
			[0.70, 0.80, 0.57, 0.13, 0.60],

			[0.24, 0.78, 0.35, 0.15, 0.60],
			[0.31, 0.74, 0.38, 0.11, 0.45],
			[0.78, 0.22, 0.65, 0.14, 0.55],
			[0.71, 0.26, 0.61, 0.11, 0.45]
		];

		this.cloudTex = this.createCloudTexture3D(124);
		this.initAll();
	}

	fract(x) {
		return x - Math.floor(x);
	}

	mix(a, b, t) {
		return a + (b - a) * t;
	}

	smoothstep(edge0, edge1, x) {
		const t = Math.max(0.0, Math.min(1.0, (x - edge0) / (edge1 - edge0)));
		return t * t * (3.0 - 2.0 * t);
	}

	hash(n) {
		return this.fract(Math.sin(n) * 43758.5453);
	}

	// Bruit 3D identique à celui de cloud.fs
	noise3D(x, y, z) {
		const px = Math.floor(x);
		const py = Math.floor(y);
		const pz = Math.floor(z);

		let fx = this.fract(x);
		let fy = this.fract(y);
		let fz = this.fract(z);

		fx = fx * fx * (3.0 - 2.0 * fx);
		fy = fy * fy * (3.0 - 2.0 * fy);
		fz = fz * fz * (3.0 - 2.0 * fz);

		const n = px + py * 57.0 + 113.0 * pz;

		const c000 = this.hash(n + 0.0);
		const c100 = this.hash(n + 1.0);
		const c010 = this.hash(n + 57.0);
		const c110 = this.hash(n + 58.0);
		const c001 = this.hash(n + 113.0);
		const c101 = this.hash(n + 114.0);
		const c011 = this.hash(n + 170.0);
		const c111 = this.hash(n + 171.0);

		const x00 = this.mix(c000, c100, fx);
		const x10 = this.mix(c010, c110, fx);
		const x01 = this.mix(c001, c101, fx);
		const x11 = this.mix(c011, c111, fx);

		const y0 = this.mix(x00, x10, fy);
		const y1 = this.mix(x01, x11, fy);

		return this.mix(y0, y1, fz);
	}

	fbm3D(x, y, z) {
		let val = 0.0;
		let amp = 0.5;
		let freq = 4.0;
		for (let i = 0; i < 4; i++) {
			val += amp * this.noise3D(x * freq, y * freq, z * freq);
			freq *= 2.0;
			amp *= 0.5;
		}
		return val;
	}

	densitySphere(u, v, w) {
		let d = 0.0;
		for (let i = 0; i < this.spheres.length; i++) {
			const s = this.spheres[i];
			const dx = u - s[0];
			const dy = v - s[1];
			const dz = w - s[2];
			const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
			const r = s[3];
			const dSphere = s[4];

			//const dSphere = this.smoothstep(s[3], s[3] * 0.4, dist) * s[4];
			if(dist < r){
				const ds = Math.exp((-(dist*dist))/ (r*r)) * dSphere;
				d += ds;
			}
		}
		return d;
	}

	computeVoxelDensity(u, v, w) {
		const baseShape = this.densitySphere(u, v, w);
		if (baseShape <= 0.0) return 0.0;
		const n = this.fbm3D(u, v, w);
		const perlinContrast = this.smoothstep(0.25, 0.75, n);
		const d = baseShape * perlinContrast;
		return d;
	}

	createCloudTexture3D(size = 64) {
		const data = new Uint8Array(size * size * size);

		for (let z = 0; z < size; z++) {
			for (let y = 0; y < size; y++) {
				for (let x = 0; x < size; x++) {
					// Coordonnées normalis
					const u = x / (size - 1);
					const v = y / (size - 1);
					const w = z / (size - 1);

					// Calcul de la densi
					const d = this.computeVoxelDensity(u, v, w);

					// Stockage lin
					const idx = x + y * size + z * size * size;
					data[idx] = Math.max(0, Math.min(255, Math.floor(d * 255)));
				}
			}
		}

		const tex = gl.createTexture();
		gl.bindTexture(gl.TEXTURE_3D, tex);
		gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);

		// Envoi du volume 3D 
		gl.texImage3D(
			gl.TEXTURE_3D,
			0,               
			gl.R8,            
			size, size, size, 
			0,                
			gl.RED,           
			gl.UNSIGNED_BYTE, 
			data
		);

		gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_R, gl.CLAMP_TO_EDGE);

		gl.bindTexture(gl.TEXTURE_3D, null);
		return tex;
	}

	initAll() {
		var vertices = [
			-this.thickness, -this.thickness, this.alt,
			this.thickness, -this.thickness, this.alt,
			this.thickness,  this.thickness, this.alt,
			-this.thickness,  this.thickness, this.alt,
			-this.thickness,  this.thickness, this.alt + this.thickness,
			-this.thickness, -this.thickness, this.alt + this.thickness,
			this.thickness, -this.thickness, this.alt + this.thickness,
			this.thickness,  this.thickness, this.alt + this.thickness
		];

		var indices = [
			0, 2, 1,  0, 3, 2,
			5, 6, 7,  5, 7, 4,
			0, 1, 6,  0, 6, 5,
			2, 3, 4,  2, 4, 7,
			0, 5, 4,  0, 4, 3, 
			1, 2, 7,  1, 7, 6  
		];

		this.vBuffer = gl.createBuffer();
		gl.bindBuffer(gl.ARRAY_BUFFER, this.vBuffer);
		gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW);
		this.vBuffer.itemSize = 3;
		this.vBuffer.numItems = 8;

		this.iBuffer = gl.createBuffer();
		gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.iBuffer);
		gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);
		this.iBuffer.numItems = indices.length;

		loadShaders(this);
	}

	setShadersParams() {
		gl.useProgram(this.shader);

		// Attrib de somm
		this.shader.vAttrib = gl.getAttribLocation(this.shader, "aVertexPosition");
		gl.enableVertexAttribArray(this.shader.vAttrib);
		gl.bindBuffer(gl.ARRAY_BUFFER, this.vBuffer);
		gl.vertexAttribPointer(this.shader.vAttrib, this.vBuffer.itemSize, gl.FLOAT, false, 0, 0);

		this.shader.pMatrixUniform = gl.getUniformLocation(this.shader, "uPMatrix");
		this.shader.mvMatrixUniform = gl.getUniformLocation(this.shader, "uModelViewMatrix");
		this.shader.uInvMVMatrix = gl.getUniformLocation(this.shader, "uInvModelViewMatrix");

		mat4.identity(mvMatrix);
		mat4.translate(mvMatrix, distCENTER);
		mat4.multiply(mvMatrix, rotMatrix);

		gl.uniformMatrix4fv(this.shader.pMatrixUniform, false, pMatrix);
		gl.uniformMatrix4fv(this.shader.mvMatrixUniform, false, mvMatrix);

		var invMVMatrix = mat4.create();
		mat4.inverse(mvMatrix, invMVMatrix);
		gl.uniformMatrix4fv(this.shader.uInvMVMatrix, false, invMVMatrix);

		// Param de la boite nuageuse
		this.shader.uDensity = gl.getUniformLocation(this.shader, "uDensity");
		this.shader.uDensityA = gl.getUniformLocation(this.shader, "uDensityA");
		this.shader.uAlt = gl.getUniformLocation(this.shader, "uAlt");
		this.shader.uThickness = gl.getUniformLocation(this.shader, "uThickness");
		this.shader.uSize = gl.getUniformLocation(this.shader, "uSize");

		gl.uniform1f(this.shader.uDensity, this.density);
		gl.uniform1f(this.shader.uDensityA, DensityA);
		gl.uniform1f(this.shader.uAlt, this.alt);
		gl.uniform1f(this.shader.uThickness, this.thickness);
		gl.uniform1f(this.shader.uSize, this.size);

		// Lumiere 
		this.shader.uLightPos = gl.getUniformLocation(this.shader, "uLightPos");
		this.shader.uLightColor = gl.getUniformLocation(this.shader, "uLightColor");
		gl.uniform3fv(this.shader.uLightPos, lightPos);
		gl.uniform4fv(this.shader.uLightColor, [0.9, 0.95, 1.0, 1.0]);

		//text3D
		this.shader.uCloudTex = gl.getUniformLocation(this.shader, "uCloudTex");
		gl.activeTexture(gl.TEXTURE0);
		gl.bindTexture(gl.TEXTURE_3D, this.cloudTex);
		gl.uniform1i(this.shader.uCloudTex, 0);
	}

	draw() {
		if (this.shader && this.loaded == 4 && this.iBuffer) {
			this.setShadersParams();

			gl.enable(gl.BLEND);
			gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
			gl.depthMask(false);
			gl.cullFace(gl.FRONT);

			gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.iBuffer);
			gl.drawElements(gl.TRIANGLES, this.iBuffer.numItems, gl.UNSIGNED_SHORT, 0);

			gl.cullFace(gl.BACK);
			gl.depthMask(true);
			gl.disable(gl.BLEND);
		}
	}
}

// =====================================================
// FONCTIONS GENERALES, INITIALISATIONS
// =====================================================



// =====================================================
function initGL(canvas)
{
	try {
		gl = canvas.getContext("webgl2");
		gl.viewportWidth = canvas.width;
		gl.viewportHeight = canvas.height;
		gl.viewport(0, 0, canvas.width, canvas.height);

		gl.clearColor(0.7, 0.7, 0.7, 1.0);
		gl.enable(gl.DEPTH_TEST);
		gl.enable(gl.CULL_FACE);
		gl.cullFace(gl.BACK); 
	} catch (e) {}
	if (!gl) {
		console.log("Could not initialise WebGL");
	}
}


// =====================================================
loadObjFile = function(OBJ3D)
{
	var xhttp = new XMLHttpRequest();

	xhttp.onreadystatechange = function() {
		if (xhttp.readyState == 4 && xhttp.status == 200) {
			var tmpMesh = new OBJ.Mesh(xhttp.responseText);
			OBJ.initMeshBuffers(gl,tmpMesh);
			OBJ3D.mesh=tmpMesh;
		}
	}



	xhttp.open("GET", OBJ3D.objName, true);
  xhttp.overrideMimeType('text/plain');
	xhttp.send();
}



// =====================================================
function loadShaders(Obj3D) {
	loadShaderText(Obj3D,'.vs');
	loadShaderText(Obj3D,'.fs');
}

// =====================================================
function loadShaderText(Obj3D,ext) {   // lecture asynchrone...
  var xhttp = new XMLHttpRequest();
  
  xhttp.onreadystatechange = function() {
	if (xhttp.readyState == 4 && xhttp.status == 200) {
		if(ext=='.vs') { Obj3D.vsTxt = xhttp.responseText; Obj3D.loaded ++; }
		if(ext=='.fs') { Obj3D.fsTxt = xhttp.responseText; Obj3D.loaded ++; }
		if(Obj3D.loaded==2) {
			Obj3D.loaded ++;
			compileShaders(Obj3D);
			Obj3D.loaded ++;
		}
	}
  }
  
  Obj3D.loaded = 0;
  xhttp.open("GET",'shaders/' + Obj3D.shaderName + ext, true);
  xhttp.overrideMimeType('text/plain');
  xhttp.send();
}


// =====================================================
function compileShaders(Obj3D)
{
	Obj3D.vshader = gl.createShader(gl.VERTEX_SHADER);
	gl.shaderSource(Obj3D.vshader, Obj3D.vsTxt);
	gl.compileShader(Obj3D.vshader);
	if (!gl.getShaderParameter(Obj3D.vshader, gl.COMPILE_STATUS)) {
		console.log("Vertex Shader FAILED... "+Obj3D.shaderName+".vs");
		console.log(gl.getShaderInfoLog(Obj3D.vshader));
	}

	Obj3D.fshader = gl.createShader(gl.FRAGMENT_SHADER);
	gl.shaderSource(Obj3D.fshader, Obj3D.fsTxt);
	gl.compileShader(Obj3D.fshader);
	if (!gl.getShaderParameter(Obj3D.fshader, gl.COMPILE_STATUS)) {
		console.log("Fragment Shader FAILED... "+Obj3D.shaderName+".fs");
		console.log(gl.getShaderInfoLog(Obj3D.fshader));
	}

	Obj3D.shader = gl.createProgram();
    gl.attachShader(Obj3D.shader, Obj3D.vshader);
    gl.attachShader(Obj3D.shader, Obj3D.fshader);
    gl.linkProgram(Obj3D.shader);
    if (!gl.getProgramParameter(Obj3D.shader, gl.LINK_STATUS)) {
		console.log("Could not initialise shaders");
		console.log(gl.getShaderInfoLog(Obj3D.shader));
	}
}


// =====================================================
function webGLStart() {


	
	var canvas = document.getElementById("WebGL-test");

	canvas.onmousedown = handleMouseDown;
	document.onmouseup = handleMouseUp;
	document.onmousemove = handleMouseMove;
	canvas.onwheel = handleMouseWheel;

	initGL(canvas);

	mat4.perspective(45, gl.viewportWidth / gl.viewportHeight, 0.1, 100.0, pMatrix);
	mat4.identity(rotMatrix);
	mat4.rotate(rotMatrix, rotX, [1, 0, 0]);
	mat4.rotate(rotMatrix, rotY, [0, 0, 1]);

	distCENTER = vec3.create([0.0, -0.5, -5.0]);
	
	PLANE = new plane();
	LAND = new land();
	RIVER = new river();
	OBSTACLE = new obstacle(-5.0, 0.0, -0.3, 0.3, -0.5, 1.0);

	OBJ1 = new objmesh('obj/bunny.obj');
	//OBJ2 = new objmesh('porsche.obj');
	WAVE = new wave();
	CLOUD = new cloud();
	afficherOndes();
	
	tick();
}


// =====================================================
function drawScene() {
	gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
	if(isLandDisplay) LAND.draw();
	if(isObjDisplay) OBJ1.draw();
	if(isWaterDisplay) RIVER.draw();
	if(isWaveDisplay) WAVE.draw();
	if(isWaveDisplay && isObstacleDisplay && OBSTACLE) OBSTACLE.draw();
	if(isCloudDisplay) CLOUD.draw();

}

function afficherOndes() {
		if (!WAVE) return;
		wavesList.innerHTML = '';

		for (let i = 0; i < WAVE.lambda.length; i++) {
			const li = document.createElement('li');
			li.className = 'list-group-item bg-dark text-light border-secondary d-flex justify-content-between align-items-center py-1 px-2 small';

			li.innerHTML = `
			<span>
				<strong class="text-secondary">λ :</strong> ${WAVE.lambda[i]} 
				<span class="text-secondary mx-1">|</span> 
				<strong class="text-secondary">Orientation :</strong> ${WAVE.orientation[i]}
			</span>
			<button class="btn btn-sm btn-outline-danger py-0 px-2" data-index="${i}">×</button>
			`;

			wavesList.appendChild(li);
		}
		console.log("Lambdas :", WAVE.lambda);
		console.log("Orientations :", WAVE.orientation);
}

document.addEventListener("DOMContentLoaded", () => {
    var toggle = document.getElementById("wireframeSwitch");
    if (toggle) {
		isWireframe = toggle.checked;
        toggle.addEventListener("change", (e) => {
            isWireframe = e.target.checked;
        });
    }

	var toggleObstacle = document.getElementById("obstacleDisplay");
	if (toggleObstacle) {
		isObstacleDisplay = toggleObstacle.checked;
		toggleObstacle.addEventListener("change", (e) => {
			isObstacleDisplay = e.target.checked;
			
		});
	}

	const reflectionSlider = document.getElementById("reflectionStrengthSlider");
	const reflectionValue = document.getElementById("reflectionStrengthValue");

	if (reflectionSlider) {
		if (reflectionValue) {
			reflectionValue.textContent = parseFloat(reflectionSlider.value).toFixed(2);
		}
		reflectionSlider.addEventListener("input", (e) => {
			const val = parseFloat(e.target.value);
			if (reflectionValue) {
				reflectionValue.textContent = val.toFixed(2);
			}
			if (!WAVE) return;
			WAVE.reflectionStrength = val;
		});
	}

	var toggleText = document.getElementById("textureActivation");
    if (toggleText) {
		isTextured = toggleText.checked;
        toggleText.addEventListener("change", (e) => {
            isTextured = e.target.checked;
        });
    }

	var toggleDisplay = document.getElementById("landDisplay");
    if (toggleDisplay) {
		isLandDisplay = toggleDisplay.checked;
        toggleDisplay.addEventListener("change", (e) => {
            isLandDisplay = e.target.checked;
        });
    }

	document.getElementById("terrainSelect").addEventListener("change", (e) => {
		if(!LAND) return;
		var newImg = new Image();
		newImg.src = e.target.value;
		newImg.onload = () => {
			LAND.buildTerrain(newImg.width, newImg.height);
			LAND.initHeighMap(newImg);
		};
	});

	document.getElementById("textureSelect").addEventListener("change", (e) => {
		var newText = new Image();
		newText.src = e.target.value;
		newText.onload = () => {
			if (!LAND) return;
			LAND.initTexture(newText);
		};
	});

	var toggleText = document.getElementById("objDisplay");
    if (toggleText) {
		isObjDisplay = toggleText.checked;
        toggleText.addEventListener("change", (e) => {
            isObjDisplay = e.target.checked;
        });
    }

	document.getElementById("objSelect").addEventListener("change", (e) => {
		if (!OBJ1) return;
		OBJ1 = new objmesh('obj/'+ e.target.value);
	});
	const densityASlider = document.getElementById("densityASlider");
	const densityAValue = document.getElementById("densityAValue");

	if (densityASlider) {
		DensityA = parseFloat(densityASlider.value);
		densityASlider.addEventListener("input", (e) => {
			DensityA = parseFloat(e.target.value);
			if (densityAValue) {
				densityAValue.textContent = DensityA.toFixed(1);
			}
		});
	}

	/* REMETTRE AVEC AFFICHAGE RIVIERE
	var toggleText = document.getElementById("waterDisplay");
    if (toggleText) {
		isWaterDisplay = toggleText.checked;
        toggleText.addEventListener("change", (e) => {
            isWaterDisplay = e.target.checked;
        });
    }

	document.getElementById("waterTextureSelect").addEventListener("change", (e) => {
		if (!RIVER) return;
		RIVER.texture = RIVER.loadTexture('texture/' + e.target.value);
	});

	document.getElementById("waterBumMapSelect").addEventListener("change", (e) => {
		if (!RIVER) return;
		RIVER.bumpmap = RIVER.loadTexture('bumpmap/' + e.target.value);
	});
	*/


	var toggleText = document.getElementById("waveDisplay");
	if(toggleText) {
		isWaveDisplay = toggleText.checked;
		toggleText.addEventListener("change", (e) => {
			isWaveDisplay = e.target.checked;
		});
	}

	document.getElementById("nTiles").addEventListener("change", (e) => {
		if(!WAVE) return;
		WAVE.ntiles = e.target.value ;
	})

	document.getElementById("deltaProfil").addEventListener("change", (e) => {
		if(!WAVE) return;
		WAVE.delta_profil = e.target.value ;
	})

	document.getElementById("waveDebug").addEventListener("change", (e) => {
		if(!WAVE) return;
		WAVE.debug = e.target.value ;
	})


	const lambdaInput = document.getElementById('lambdaInput');
	const orientationInput = document.getElementById('orientationInput');
	const addWaveBtn = document.getElementById('addWaveBtn');
	const wavesList = document.getElementById('wavesList');
	
	function ajouterOnde() {
	const valLambda = parseFloat(lambdaInput.value);
	const valOrientation = parseFloat(orientationInput.value);

	if (!isNaN(valLambda) && !isNaN(valOrientation)) {
		WAVE.lambda.push(valLambda); 
		WAVE.orientation.push(valOrientation);

		lambdaInput.value = '';
		orientationInput.value = '';
		lambdaInput.focus();

		afficherOndes();
	}
	}

	addWaveBtn.addEventListener('click', ajouterOnde);

	[lambdaInput, orientationInput].forEach(input => {
	input.addEventListener('keypress', (e) => {
		if (e.key === 'Enter') ajouterOnde();
	});
	});

	wavesList.addEventListener('click', (e) => {
	if (e.target.tagName === 'BUTTON') {
		const index = parseInt(e.target.getAttribute('data-index'), 10);
		
		WAVE.lambda.splice(index, 1);
		WAVE.orientation.splice(index, 1);

		afficherOndes();
	}
	});

	var toggleText = document.getElementById("cloudDisplay");
	if(toggleText) {
		isCloudDisplay = toggleText.checked;
		toggleText.addEventListener("change", (e) => {
			isCloudDisplay = e.target.checked;
		});
	}
})



