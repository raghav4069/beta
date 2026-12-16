package com.grandtreatauto7;

import android.opengl.GLES20;
import android.opengl.GLSurfaceView;
import android.opengl.Matrix;
import java.nio.*;
import javax.microedition.khronos.egl.EGLConfig;
import javax.microedition.khronos.opengles.GL10;

public class GameRenderer implements GLSurfaceView.Renderer {
    volatile float moveX=0, moveZ=0, turn=0;
    volatile boolean firstPerson=false, inCar=false;
    float[] projection=new float[16], view=new float[16], model=new float[16], mvp=new float[16];
    int program, pos, matrix, color;
    FloatBuffer vertices;
    final float[] cube={
      -1,-1,-1, 1,-1,-1, 1,1,-1, -1,-1,-1, 1,1,-1, -1,1,-1,
      -1,-1,1, 1,1,1, 1,-1,1, -1,-1,1, -1,1,1, 1,1,1,
      -1,-1,-1, -1,1,-1, -1,1,1, -1,-1,-1, -1,1,1, -1,-1,1,
      1,-1,-1, 1,-1,1, 1,1,1, 1,-1,-1, 1,1,1, 1,1,-1,
      -1,1,-1, 1,1,-1, 1,1,1, -1,1,-1, 1,1,1, -1,1,1,
      -1,-1,-1, -1,-1,1, 1,-1,1, -1,-1,-1, 1,-1,1, 1,-1,-1
    };
    public void onSurfaceCreated(GL10 gl,EGLConfig cfg){
        GLES20.glClearColor(0.48f,0.72f,0.88f,1); GLES20.glEnable(GLES20.GL_DEPTH_TEST);
        String vs="attribute vec4 aPosition; uniform mat4 uMVP; void main(){gl_Position=uMVP*aPosition;}";
        String fs="precision mediump float; uniform vec4 uColor; void main(){gl_FragColor=uColor;}";
        int v=shader(GLES20.GL_VERTEX_SHADER,vs), f=shader(GLES20.GL_FRAGMENT_SHADER,fs);
        program=GLES20.glCreateProgram(); GLES20.glAttachShader(program,v); GLES20.glAttachShader(program,f); GLES20.glLinkProgram(program);
        pos=GLES20.glGetAttribLocation(program,"aPosition"); matrix=GLES20.glGetUniformLocation(program,"uMVP"); color=GLES20.glGetUniformLocation(program,"uColor");
        ByteBuffer bb=ByteBuffer.allocateDirect(cube.length*4).order(ByteOrder.nativeOrder()); vertices=bb.asFloatBuffer(); vertices.put(cube).position(0);
    }
    int shader(int type,String src){int s=GLES20.glCreateShader(type);GLES20.glShaderSource(s,src);GLES20.glCompileShader(s);return s;}
    public void onSurfaceChanged(GL10 gl,int w,int h){GLES20.glViewport(0,0,w,h);Matrix.perspectiveM(projection,0,65,(float)w/h,0.1f,250f);}
    public void onDrawFrame(GL10 gl){
        GLES20.glClear(GLES20.GL_COLOR_BUFFER_BIT|GLES20.GL_DEPTH_BUFFER_BIT);
        float px=moveX, pz=moveZ;
        float camX=firstPerson?px:px-5, camY=firstPerson?1.6f:5.2f, camZ=firstPerson?pz+0.1f:pz+8;
        Matrix.setLookAtM(view,0,camX,camY,camZ,px,0.8f,pz,0,1,0);
        GLES20.glUseProgram(program); GLES20.glEnableVertexAttribArray(pos);
        GLES20.glVertexAttribPointer(pos,3,GLES20.GL_FLOAT,false,0,vertices);
        draw(0,-0.7f,0,90,0.5f,90,0.32f,0.36f,0.39f,1);
        // City blocks and streets
        for(int x=-5;x<=5;x++) for(int z=-8;z<=5;z++){
            float wx=x*5f, wz=z*5f;
            draw(wx,-0.15f,wz,2.2f,0.12f,2.2f,0.12f,0.14f,0.17f,1);
            if((x+z)%3!=0){
                float bh=2.5f+((x*x+z*z)%5)*0.75f;
                float shade=0.35f+((x*3-z*2+30)%5)*0.07f;
                draw(wx, bh/2-0.05f,wz,1.65f,bh/2,1.65f,shade,shade+0.08f,shade+0.16f,1);
            }
        }
        // Player and nearby vehicle
        if(inCar) draw(px,0.55f,pz,1.2f,0.55f,2.1f,0.85f,0.12f,0.08f,1);
        else draw(px,0.9f,pz,0.35f,0.9f,0.35f,0.95f,0.72f,0.48f,1);
        draw(px+3,0.45f,pz+2,1.0f,0.45f,1.8f,0.08f,0.45f,0.85f,1);
        GLES20.glDisableVertexAttribArray(pos);
    }
    void draw(float x,float y,float z,float sx,float sy,float sz,float r,float g,float b,float a){
        Matrix.setIdentityM(model,0); Matrix.translateM(model,0,x,y,z); Matrix.scaleM(model,0,sx,sy,sz);
        Matrix.multiplyMM(mvp,0,view,0,model,0); float[] out=new float[16]; Matrix.multiplyMM(out,0,projection,0,mvp,0);
        GLES20.glUniformMatrix4fv(matrix,1,false,out,0); GLES20.glUniform4f(color,r,g,b,a);
        GLES20.glDrawArrays(GLES20.GL_TRIANGLES,0,36);
    }
}
