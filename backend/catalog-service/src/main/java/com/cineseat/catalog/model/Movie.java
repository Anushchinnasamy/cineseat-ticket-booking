package com.cineseat.catalog.model;
import jakarta.persistence.*;
@Entity @Table(name="movies")
public class Movie{
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) public Long id;
 public String title,language,genre,duration,releaseDate,poster,banner,status,city,certificate;
 public double rating;
 @Column(length=1000) public String story;
 public Movie(){}
 public Movie(String t,String l,String g,double r,String d,String rel,String p,String b,String s,String c,String story,String cert){title=t;language=l;genre=g;rating=r;duration=d;releaseDate=rel;poster=p;banner=b;status=s;city=c;this.story=story;certificate=cert;}
}
